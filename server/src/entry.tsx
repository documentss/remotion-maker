import { registerRoot } from 'remotion'
import React from 'react'
import { Composition } from 'remotion'
import { VideoComp } from './Composition'

const RemotionRoot: React.FC = () => (
  <Composition
    id="VideoComp"
    component={VideoComp}
    durationInFrames={250}
    fps={30}
    width={1280}
    height={720}
    defaultProps={{
      items: [{ id: 1, num: '01', title: 'Example', sub: 'Description' }],
      bgColor: '#ffffff',
      textColor: '#000000',
      accentColor: '#ff0000',
      fontFamily: 'sans-serif',
      speed: 1,
    }}
  />
)

registerRoot(RemotionRoot)
