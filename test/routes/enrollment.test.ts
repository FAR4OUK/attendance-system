import { expect, it } from 'vitest';
import { buildTable } from '../../src/shared/table';
import { testEnv } from '../helpers/client';
import { student } from '../helpers/people';
import { present, school, teacherFor } from '../helpers/school';

it('isolates subject rosters, classroom actions and history while retaining legacy attendance', async () => {
  const { admin, teacher, subjectId: math, open } = await school();
  const physicsTeacher = await teacherFor(admin, 'Physics teacher');
  const physics = (await admin.client.post('/api/admin/subjects', { name: 'Physics', termStart: '2020-01-04' })).data.id;
  await admin.client.put(`/api/admin/subjects/${physics}/teachers`, { teacherIds: [physicsTeacher.id] });
  await testEnv.DB.prepare("INSERT INTO students (college_id, name, section) VALUES ('100', 'Legacy', 9)").run();
  const mathSession = await open(1);
  const physicsSession = (await physicsTeacher.person.client.post('/api/sessions', { subjectId: physics, section: 2 })).data.id;
  await present(mathSession, '100');
  await present(physicsSession, '100');
  const importList = (subjectId: number, text: string) => admin.client.post('/api/admin/class-list/commit', { subjectId, text });
  expect((await admin.client.post('/api/admin/class-list/preview', { text: '101,Shared,1' })).status).toBe(400);
  expect((await importList(99999, '101,Shared,1')).status).toBe(404);
  expect((await importList(math, 'id,name,section\n101,Shared Math,2\n102,Math Only,1')).data.saved).toBe(2);
  expect((await importList(physics, 'id,name,section\n101,Shared Physics,7\n103,Physics Only,2')).data.saved).toBe(2);
  expect((await importList(math, 'id,name\n101,Shared Math')).data.saved).toBe(1);

  const roster = await teacher.client.get(`/api/sessions/${mathSession}/missing`);
  expect(roster.data.students).toEqual([
    { collegeId: '102', name: 'Math Only', section: 1 },
    { collegeId: '101', name: 'Shared Math', section: 2 },
  ]);
  expect((await teacher.client.post(`/api/sessions/${mathSession}/manual`, { collegeId: '103' })).status).toBe(404);
  expect((await teacher.client.post(`/api/sessions/${mathSession}/manual`, { collegeId: '101' })).status).toBe(200);
  const live = (await teacher.client.get(`/api/sessions/${mathSession}/live`)).data;
  expect(live.people).toContainEqual(expect.objectContaining({ collegeId: '101', guest: true }));
  expect((await teacher.client.put(`/api/table/${math}/exempt`, { collegeId: '103' })).status).toBe(404);
  expect((await teacher.client.put(`/api/table/${math}/override`, { collegeId: '103', week: '2026-01-01', value: 'present' })).status).toBe(404);

  expect((await teacher.client.put('/api/students/101/section', { subjectId: math, section: 3 })).status).toBe(200);
  expect((await teacher.client.put('/api/students/101/section', { subjectId: physics, section: 3 })).status).toBe(403);
  const mathTable = buildTable((await teacher.client.get(`/api/table/${math}`)).data);
  expect(mathTable.students.map(({ collegeId, section }) => [collegeId, section])).toEqual([['102', 1], ['101', 3]]);
  expect(mathTable.others.map(({ collegeId }) => collegeId)).toEqual(['100']);
  const csv = (await teacher.client.get(`/api/table/${math}/export`)).text;
  expect(csv).toContain('Math Only');
  expect(csv).toContain('Legacy');
  expect(csv).not.toContain('Physics Only');

  expect((await physicsTeacher.person.client.post(`/api/sessions/${physicsSession}/manual`, { collegeId: '101' })).status).toBe(200);
  const mathHistory = await teacher.client.get(`/api/students/101/history?subjectId=${math}`);
  expect(mathHistory.data.subjects.map(({ id }: { id: number }) => id)).toEqual([math]);
  expect(mathHistory.data.records.map(({ subject }: { subject: string }) => subject)).toEqual(['Math']);
  expect((await teacher.client.get(`/api/students/101/history?subjectId=${physics}`)).status).toBe(403);
  const physicsHistory = (await physicsTeacher.person.client.get(`/api/students/101/history?subjectId=${physics}`)).data;
  expect(physicsHistory.student).toMatchObject({ name: 'Shared Physics', section: 7 });
  const p = await student('101');
  const me = (await p.client.get('/api/me')).data;
  expect(me.subjects.map(({ id }: { id: number }) => id).sort()).toEqual([math, physics]);
  const adminHistory = (await admin.client.get('/api/students/101/history')).data;
  expect(adminHistory.records.map(({ subject }: { subject: string }) => subject).sort()).toEqual(['Math', 'Physics']);

  expect((await teacher.client.post(`/api/table/${math}/link`, { fromId: '100', toId: '102' })).status).toBe(200);
  const physicsLegacy = (await physicsTeacher.person.client.get(`/api/students/100/history?subjectId=${physics}`)).data;
  expect(physicsLegacy.records).toHaveLength(1);
  expect(await testEnv.DB.prepare('SELECT college_id FROM attendance WHERE session_id = ? AND college_id = ?')
    .bind(mathSession, '102').first('college_id')).toBe('102');
});
