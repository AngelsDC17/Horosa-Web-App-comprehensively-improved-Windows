import React from 'react';
import { connect  } from 'dva';
import { withRouter } from 'umi';
import { ConfigProvider } from "antd";
import zhCN from "antd/es/locale/zh_CN";
import enUS from "antd/es/locale/en_US";
import App from './app';
import moment from 'moment';
import 'moment/locale/zh-cn';
import { setGlobalStore, } from '../utils/storageutil';
import { UI_EN, SCRIPT_APPLIED_EVENT, getStoredScriptMode, currentScriptMode } from '../utils/scriptMode';

function RootLayout(props){
    const {children, location} = props;
    moment.locale('zh-cn');
    // 英文界面:antd 自带的字(日期面板 / 分页 / 空态)换英文语言包;全局 moment 语言不动(按日期格式算出的数据不随界面变)
    const [uiMode, setUiMode] = React.useState(()=>getStoredScriptMode());
    React.useEffect(()=>{
        const onApplied = (e)=>setUiMode((e && e.detail && e.detail.mode) || currentScriptMode());
        window.addEventListener(SCRIPT_APPLIED_EVENT, onApplied);
        return ()=>window.removeEventListener(SCRIPT_APPLIED_EVENT, onApplied);
    }, []);

    // 两字按钮不自动插空格(「今 日」挨着「3天」字距不一):全站统一关掉
    return (
        <ConfigProvider locale={uiMode === UI_EN ? enUS : zhCN} autoInsertSpaceInButton={false}>
            <App>
                {children}
            </App>
        </ConfigProvider>
    );    
}

function mapStateToProps(state){
    setGlobalStore(state);
    return {
        ...state,
    };
}

export default withRouter(connect(mapStateToProps)(RootLayout));

