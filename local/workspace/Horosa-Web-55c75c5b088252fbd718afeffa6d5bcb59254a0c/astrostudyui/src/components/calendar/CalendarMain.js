import { Component } from 'react';
import { wrapperPropsEqual } from '../../utils/chartUpdateGuard';
import { XQTabs as Tabs } from '../xq-ui';
import { randomStr } from '../../utils/helper';
import { FreezeSubTab } from '../comp/FreezeInactive';
import { markInteractionStart, markPanelReady } from '../../utils/perfMark';
import NongLiMain from './NongLiMain';
import HuangLiMain from './HuangLiMain';
import TongshuMain from './TongshuMain';
import RiziMain from './RiziMain';

const TabPane = Tabs.TabPane;

class CalendarMain extends Component{
	// 渲染守卫:宿主无关 dispatch 不再全树重渲(nextState 引用变照常放行;
	// 开关 horosa.perf.chartSCU,语义详 chartUpdateGuard.wrapperPropsEqual)。
	shouldComponentUpdate(nextProps, nextState){
		if(nextState !== this.state){
			return true;
		}
		return !wrapperPropsEqual(this.props, nextProps);
	}


	constructor(props) {
		super(props);

		this.state = {
			divId: 'div_' + randomStr(8),
			currentTab: 'nongli',
			hook:{
				nongli:{
					fun: null
				},
				huangli:{
					fun: null
				},
				tongshu:{
					fun: null
				},
				rizi:{
					fun: null
				},
				xingli:{
					fun: null
				},

			},
		};

		this.changeTab = this.changeTab.bind(this);
		this._visitedTabs = { nongli: true };

		if(this.props.hook){
			this.props.hook.fun = (fields)=>{
				let hook = this.state.hook;
				if(hook[this.state.currentTab].fun){
					hook[this.state.currentTab].fun(fields);
				}
			};
			this.props.hook.chartFree = true;
		}

	}

	changeTab(key){
		let hook = this.state.hook;
		markInteractionStart('calendar');
		const wasVisited = !!this._visitedTabs[key];
		this._visitedTabs[key] = true;
		// 子 tab 运行时注册(__horosaCnyibuCurrentTab 同范式):AI 导出按当前子 tab 分流
		// huangli/tongshu 独立键(此前恒 calendar 聚合,两键设置面可勾恒无效)。
		try{ window.__horosaCalendarCurrentTab = key; }catch(e){ /* SSR/jest 无 window 静默 */ }
		this.setState({
			currentTab: key,
		}, ()=>{
			if(hook[key].fun){
				hook[key].fun(this.props.fields);
			}
			if(this.props.dispatch){
				this.props.dispatch({
					type: 'astro/save',
					payload: {
						currentSubTab: key,
					}
				});
			}
			if(wasVisited){
				markPanelReady('calendar');
			}
		});
	}


	render(){
		// 填满整页高度（原按 props.height-20 固定像素，比实际页面矮 ~66px 留大片空白）；
		// 子 main 皆已支持 '100%'（内部转 calc）。配合 CSS 让 tab 内容链 height:100% 逐层撑满。
		const height = '100%';
		const cur = this.state.currentTab;
		return (
			<div id={this.state.divId} className='horosa-calendar-page'>
				<Tabs
					activeKey={cur} tabPosition='right'
					onChange={this.changeTab}
					className="xq-tabs-rail horosa-calendar-tabs"
					style={{ height: '100%' }}
				>
					<TabPane tab="农历" key="nongli">
						<FreezeSubTab active={cur === 'nongli'}>{()=> (
							<NongLiMain
								height={height}
								fields={this.props.fields}
								days={this.state.days}
								predDays={this.state.predDays}
								dispatch={this.props.dispatch}
								hook={this.state.hook.nongli}
							/>
						)}</FreezeSubTab>
					</TabPane>

					<TabPane tab="老黄历" key="huangli">
						<FreezeSubTab active={cur === 'huangli'}>{()=> (
							<HuangLiMain
								height={height}
								fields={this.props.fields}
								dispatch={this.props.dispatch}
								hook={this.state.hook.huangli}
							/>
						)}</FreezeSubTab>
					</TabPane>

					<TabPane tab="通书择日" key="tongshu">
						<FreezeSubTab active={cur === 'tongshu'}>{()=> (
							<TongshuMain
								height={height}
								fields={this.props.fields}
								dispatch={this.props.dispatch}
								hook={this.state.hook.tongshu}
							/>
						)}</FreezeSubTab>
					</TabPane>

					<TabPane tab="日子馆" key="rizi">
						<FreezeSubTab active={cur === 'rizi'}>{()=> (
							<RiziMain
								height={height}
								fields={this.props.fields}
								dispatch={this.props.dispatch}
								hook={this.state.hook.rizi}
							/>
						)}</FreezeSubTab>
					</TabPane>

				</Tabs>
			</div>
		);
	}
}

export default CalendarMain;
