import React from 'react'
import Assembly from '../components/Assembly'
import { SinglePage, PageFrame } from 'cs-web-components-base';

function Assemblypg() {
  return (
    <SinglePage
        frameComponent={PageFrame.ApplicationFrame}
        pageContent={Assembly}
      />
    );
}

export default Assemblypg