import { memo } from 'react';
import CnTraditionInput from './CnTraditionInput';
import BaZiLuckFlowPanel from './BaZiLuckFlowPanel';
import { chartDayBoundary } from '../../utils/dayBoundaryResolve';

export const MemoCnTraditionInput = memo(CnTraditionInput);
export const MemoBaZiLuckFlowPanel = memo(BaZiLuckFlowPanel);
export const EMPTY_BAZI = {};
export const EMPTY_PARAMS = {};

export function memoBaziParams(host, fields){
	const opt = host.state.baziOpt;
	const db = chartDayBoundary(fields);
	const cache = host._paramsCache;
	if(cache && cache.fields === fields && cache.opt === opt
		&& cache.a23 === db.after23NewDay && cache.lz === db.lateZiHourUseNextDay){
		return cache.out;
	}
	const out = host.genParams(fields);
	host._paramsCache = { fields, opt, a23: db.after23NewDay, lz: db.lateZiHourUseNextDay, out };
	return out;
}

export function memoChartBazi(host, coreBazi, directBazi, resolve){
	const cache = host._chartBaziCache;
	if(cache && cache.core === coreBazi && cache.direct === directBazi){
		return cache.out;
	}
	const out = resolve(coreBazi, directBazi);
	host._chartBaziCache = { core: coreBazi, direct: directBazi, out };
	return out;
}
