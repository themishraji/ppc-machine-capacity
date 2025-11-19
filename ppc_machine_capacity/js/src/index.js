import {Registry} from 'cs-web-components-base';
import {prefixNS} from './helpers';
import reducer from './reducers/reducers';
import MainComponent from './containers/MainComponent';
import Assemblypg from './containers/Assemblypg';

Registry.registerComponent(prefixNS('MainComponent'), MainComponent);
Registry.registerReducer(prefixNS('reducer'), reducer);
Registry.registerComponent(prefixNS('Assemblypg'), Assemblypg);

export default {
    MainComponent,
    Assemblypg
};
