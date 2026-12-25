import { buildDataWarmTasks } from '../dataWarmTasks';
import { buildRegisteredDataWarmTasks } from '../idleWarmQueue';

const registryKeys = () => buildRegisteredDataWarmTasks({}, null).map((t) => t.name);

describe('dataWarmTasks 注册表', () => {
	test('登记序 = 执行序:轻端点在前,重端点 /jieqi/year 垫底', () => {
		expect(registryKeys()).toEqual([
			'direction:pd',
			'india:birth',
			'ziwei:birth',
			'guolao:natal',
			'germany:midpoint',
			'dunjia:stage1',
			'taiyi:stage1',
			'jieqi:year',
		]);
	});

	test('🔴 本轮补入的四条在册(此前是漏项)', () => {
		const keys = registryKeys();
		['ziwei:birth', 'dunjia:stage1', 'taiyi:stage1', 'jieqi:year'].forEach((k) => {
			expect(keys).toContain(k);
		});
	});

	test('buildDataWarmTasks 铺出的任务与登记一一对应,且 task 可调用', () => {
		const tasks = buildDataWarmTasks({}, null);
		expect(tasks.map((t) => t.name)).toEqual(registryKeys());
		tasks.forEach((t) => {
			expect(typeof t.task).toBe('function');
		});
	});
});
