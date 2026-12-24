import { Component } from 'react';
import { wrapperPropsEqual } from '../../utils/chartUpdateGuard';
import { Row, Col } from 'antd';
import { XQTabs as Tabs } from '../xq-ui';
import AstroDoubleChart from './AstroDoubleChart';
import AspectInfo from '../relative/AspectInfo';
import MidpointInfo from '../relative/MidpointInfo';
import AntisciaInfo from '../relative/AntisciaInfo';
import * as AstroConst from '../../constants/AstroConst';
import * as AstroText from '../../constants/AstroText';
import { randomStr, } from '../../utils/helper';
import { FreezeSubTab } from '../comp/FreezeInactive';
import '../../css/styles.less';

const TabPane = Tabs.TabPane;

class AstroCompare extends Component{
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
			activeTab: '1',
		}

		this.changeTab = this.changeTab.bind(this);
	}

	changeTab(key){
		this.setState({ activeTab: key });
	}

	static getDerivedStateFromProps(props, state){
		const resobj = props.value ? props.value : {};
		if((state.activeTab === '2' && !resobj.antiscias) || (state.activeTab === '3' && !resobj.midpoints)){
			return { activeTab: '1' };
		}
		return null;
	}

	render(){
		let resobj = this.props.value ? this.props.value : {};
		let chartObj = {
			natualChart: resobj.natual,
			dirChart: resobj.dir,
		};

		let title = this.props.title ? this.props.title : '外圈';
		let innerTitle = this.props.innerTitle ? this.props.innerTitle : '内圈';
		let height = this.props.height ? this.props.height : 760;

		let showAntiscia = resobj.antiscias ? true : false;
		let showMidpoint = resobj.midpoints ? true : false;
		let style = {
			height: (height-20) + 'px',
			overflowY:'auto', 
			overflowX:'hidden',
		};

		let activeTab = this.state.activeTab;
		if((activeTab === '2' && !showAntiscia) || (activeTab === '3' && !showMidpoint)){
			activeTab = '1';
		}

		return (
			<div>
				<Row gutter={6}>
					<Col span={17}>
						<AstroDoubleChart value={chartObj} 
							height={height}
							planetDisplay={this.props.planetDisplay}
							lotsDisplay={this.props.lotsDisplay}
							chartDisplay={this.props.chartDisplay}
							showAstroMeaning={this.props.showAstroMeaning}
						/>
					</Col>
					<Col span={7}>
						<Tabs activeKey={activeTab} onChange={this.changeTab} tabPosition='top'>
							<TabPane tab="相位" key="1">
								<FreezeSubTab active={activeTab === '1'}>{()=>(
									<AspectInfo
										value={this.props.value}
										title={title}
										innerTitle={innerTitle}
										height={height-20}
										planetDisplay={this.props.planetDisplay}
										lotsDisplay={this.props.lotsDisplay}
										dirChart={resobj.dir}
										natualChart={resobj.natual}
										showPlanetHouseInfo={this.props.showPlanetHouseInfo}
										showAstroMeaning={this.props.showAstroMeaning}
									/>
								)}</FreezeSubTab>
							</TabPane>
							{
								showAntiscia && (
									<TabPane tab="映点" key="2">
										<FreezeSubTab active={activeTab === '2'}>{()=>(
											<AntisciaInfo
												value={resobj}
												title={title}
												innerTitle={innerTitle}
												height={height-20}
												planetDisplay={this.props.planetDisplay}
												lotsDisplay={this.props.lotsDisplay}
												dirChart={resobj.dir}
												natualChart={resobj.natual}
												showPlanetHouseInfo={this.props.showPlanetHouseInfo}
												showAstroMeaning={this.props.showAstroMeaning}
											/>
										)}</FreezeSubTab>
									</TabPane>
								)
							}
							{
								showMidpoint && (
									<TabPane tab="中点" key="3">
										<FreezeSubTab active={activeTab === '3'}>{()=>(
											<MidpointInfo
												value={resobj.midpoints}
												title={title}
												innerTitle={innerTitle}
												height={height-20}
												planetDisplay={this.props.planetDisplay}
												lotsDisplay={this.props.lotsDisplay}
												dirChart={resobj.dir}
												natualChart={resobj.natual}
												showPlanetHouseInfo={this.props.showPlanetHouseInfo}
												showAstroMeaning={this.props.showAstroMeaning}
											/>
										)}</FreezeSubTab>
									</TabPane>
								)
							}
						</Tabs>
					</Col>
				</Row>
			</div>
		)
	}
}

export default AstroCompare;
