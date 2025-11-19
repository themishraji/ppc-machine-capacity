import React from 'react';
// import HelloWorld from '../components/HelloWorld';
import App from '../components/App';
import { SinglePage, PageFrame } from 'cs-web-components-base';

export default class MainComponent extends React.Component {
  render() {
    return (
      <SinglePage
        frameComponent={PageFrame.ApplicationFrame}
        pageContent={App}
      />
    );
  }
}
