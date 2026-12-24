import request from '../../utils/request';
import * as Constants from '../../utils/constants';
import { buildPrimaryDirectionRequestFor } from './main/pdRequest';

export function buildPrimaryDirectionRequestPure(chartObj, fields, override = {}){
	return buildPrimaryDirectionRequestFor({ chartObj, fields }, chartObj, override);
}

export async function warmPrimaryDirection(chartObj, fields){
	try{
		const req = buildPrimaryDirectionRequestPure(chartObj, fields, {});
		if(!req){ return null; }
		return await request(`${Constants.ServerRoot}/predict/pd`, {
			body: JSON.stringify(req),
			silent: true,
			retry: { retries: 0 },
		});
	}catch(e){
		return null;
	}
}
