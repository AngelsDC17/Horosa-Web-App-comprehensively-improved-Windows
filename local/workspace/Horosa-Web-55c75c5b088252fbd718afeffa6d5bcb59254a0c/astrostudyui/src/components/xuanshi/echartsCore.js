import * as echarts from 'echarts/core';
import { LineChart, EffectScatterChart } from 'echarts/charts';
import {
	GridComponent,
	TooltipComponent,
	AxisPointerComponent,
	LegendComponent,
	LegendScrollComponent,
	GeoComponent,
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

echarts.use([
	LineChart,
	EffectScatterChart,
	GridComponent,
	TooltipComponent,
	AxisPointerComponent,
	LegendComponent,
	LegendScrollComponent,
	GeoComponent,
	CanvasRenderer,
]);

export default echarts;
