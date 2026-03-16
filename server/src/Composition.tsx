import React from 'react'
import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion'

export interface Item {
  id: number
  num: string
  title: string
  sub: string
}

export interface VideoProps {
  items: Item[]
  bgColor: string
  textColor: string
  accentColor: string
  fontFamily: string
  speed: number
}

export const VideoComp: React.FC<VideoProps> = ({ items, bgColor, textColor, accentColor, fontFamily, speed }) => {
  const frame = useCurrentFrame()
  return (
    <AbsoluteFill style={{ backgroundColor: bgColor, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0 80px', fontFamily }}>
      <p style={{ color: '#888', fontSize: 28, marginBottom: 32, letterSpacing: 6, opacity: interpolate(frame, [0, 20 / speed], [0, 1], { extrapolateRight: 'clamp' }) }}>
        이 영상 끝까지 보시면
      </p>
      <div style={{ width: 96, height: 2, backgroundColor: accentColor, marginBottom: 48, opacity: interpolate(frame, [10, 30 / speed], [0, 1], { extrapolateRight: 'clamp' }) }} />
      {items.map((item, i) => {
        const delay = (20 + i * 25) / speed
        const opacity = interpolate(frame, [delay, delay + 20 / speed], [0, 1], { extrapolateRight: 'clamp' })
        const translateY = interpolate(frame, [delay, delay + 20 / speed], [30, 0], { extrapolateRight: 'clamp' })
        return (
          <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 24, marginBottom: 32, width: '100%', maxWidth: 760, opacity, transform: `translateY(${translateY}px)` }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', border: `2px solid ${accentColor}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <span style={{ color: accentColor, fontWeight: 'bold', fontSize: 18 }}>{item.num}</span>
            </div>
            <div>
              <p style={{ color: textColor, fontWeight: 'bold', fontSize: 32, margin: 0 }}>{item.title}</p>
              <p style={{ color: accentColor, fontSize: 22, margin: '4px 0 0 0' }}>{item.sub}</p>
            </div>
          </div>
        )
      })}
      <p style={{ color: textColor, fontWeight: 'bold', fontSize: 40, marginTop: 32, opacity: interpolate(frame, [90 / speed, 110 / speed], [0, 1], { extrapolateRight: 'clamp' }) }}>
        자, 시작할게요
      </p>
    </AbsoluteFill>
  )
}
