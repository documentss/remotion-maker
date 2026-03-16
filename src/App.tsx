import React, { useState } from 'react'

const RENDER_SERVER = import.meta.env.VITE_RENDER_SERVER ?? 'http://localhost:3001'
import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion'
import { Player } from '@remotion/player'
import './App.css'

interface Item {
  id: number
  num: string
  title: string
  sub: string
}

interface VideoProps {
  items: Item[]
  bgColor: string
  textColor: string
  accentColor: string
  fontFamily: string
  speed: number
}

const VideoComp: React.FC<VideoProps> = ({ items, bgColor, textColor, accentColor, fontFamily, speed }) => {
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

export default function App() {
  const [items, setItems] = useState<Item[]>([
    { id: 1, num: '01', title: '왜 Claude Code가 안 늘었는지 이유', sub: '이제 명확해져요' },
    { id: 2, num: '02', title: '지금 내가 어느 단계에 있는지', sub: '파악할 수 있어요' },
    { id: 3, num: '03', title: '오늘부터 다음에 뭘 해야 하는지', sub: '딱 보여요' },
  ])
  const [bgColor, setBgColor] = useState('#ffffff')
  const [textColor, setTextColor] = useState('#000000')
  const [accentColor, setAccentColor] = useState('#ff0000')
  const [fontFamily, setFontFamily] = useState("'Noto Sans KR', 'Apple SD Gothic Neo', sans-serif")
  const [speed, setSpeed] = useState(1)
  const [rendering, setRendering] = useState(false)
  const [renderMsg, setRenderMsg] = useState('')

  const addItem = () => {
    const newNum = String(items.length + 1).padStart(2, '0')
    setItems([...items, { id: Date.now(), num: newNum, title: '새 항목', sub: '설명을 입력하세요' }])
  }

  const removeItem = (id: number) => {
    setItems(items.filter(item => item.id !== id))
  }

  const updateItem = (id: number, field: keyof Item, value: string) => {
    setItems(items.map(item => item.id === id ? { ...item, [field]: value } : item))
  }

  const handleRender = async () => {
    setRendering(true)
    setRenderMsg('렌더링 중... (30초~1분 소요)')
    try {
      const res = await fetch(`${RENDER_SERVER}/api/render`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items, bgColor, textColor, accentColor, fontFamily, speed }),
      })
      if (!res.ok) {
        const err = await res.json()
        setRenderMsg('❌ 오류: ' + err.error)
        return
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'video.mp4'
      a.click()
      URL.revokeObjectURL(url)
      setRenderMsg('✅ 다운로드 완료!')
    } catch {
      setRenderMsg('❌ 서버 연결 실패. 서버가 실행 중인지 확인하세요.')
    }
    setRendering(false)
  }

  const durationInFrames = Math.ceil((110 + items.length * 25) / speed) + 30

  return (
    <div className="app">
      <div className="title-bar">🎬 Remotion Video Maker</div>
      <div className="main">
        <div className="panel">
          <div>
            <h3>텍스트 항목</h3>
            {items.map(item => (
              <div key={item.id} style={{ marginBottom: 12, background: '#2a2a2a', borderRadius: 8, padding: 10 }}>
                <button className="remove-btn" onClick={() => removeItem(item.id)}>x</button>
                <input type="text" value={item.num} onChange={e => updateItem(item.id, 'num', e.target.value)} placeholder="번호" style={{ width: '20%', marginRight: '2%' }} />
                <input type="text" value={item.title} onChange={e => updateItem(item.id, 'title', e.target.value)} placeholder="제목" style={{ width: '78%' }} />
                <input type="text" value={item.sub} onChange={e => updateItem(item.id, 'sub', e.target.value)} placeholder="부제목" />
              </div>
            ))}
            <button className="add-btn" onClick={addItem}>+ 항목 추가</button>
          </div>
          <div>
            <h3>색상</h3>
            <div className="color-row">
              <label>배경색</label>
              <input type="color" value={bgColor} onChange={e => setBgColor(e.target.value)} />
            </div>
            <div className="color-row">
              <label>텍스트색</label>
              <input type="color" value={textColor} onChange={e => setTextColor(e.target.value)} />
            </div>
            <div className="color-row">
              <label>강조색</label>
              <input type="color" value={accentColor} onChange={e => setAccentColor(e.target.value)} />
            </div>
          </div>
          <div>
            <h3>폰트</h3>
            <select className="font-select" value={fontFamily} onChange={e => setFontFamily(e.target.value)}>
              <option value="'Noto Sans KR', 'Apple SD Gothic Neo', sans-serif">고딕 (Noto Sans KR)</option>
              <option value="'Malgun Gothic', '맑은 고딕', sans-serif">맑은 고딕</option>
              <option value="'Georgia', serif">Georgia (serif)</option>
              <option value="'Courier New', monospace">Courier New (mono)</option>
            </select>
          </div>
          <div>
            <h3>애니메이션 속도</h3>
            <div className="speed-row">
              <input type="range" min="0.5" max="3" step="0.1" value={speed} onChange={e => setSpeed(Number(e.target.value))} />
              <span>{speed.toFixed(1)}x</span>
            </div>
          </div>
          <button className="render-btn" onClick={handleRender} disabled={rendering}>
            {rendering ? '렌더링 중...' : '▶ MP4 다운로드'}
          </button>
          {renderMsg && (
            <p style={{ fontSize: 11, color: '#4ade80', marginTop: 8, wordBreak: 'break-all' }}>{renderMsg}</p>
          )}
        </div>
        <div className="preview">
          <div className="preview-frame">
            <Player
              component={VideoComp}
              inputProps={{ items, bgColor, textColor, accentColor, fontFamily, speed }}
              durationInFrames={durationInFrames}
              fps={30}
              compositionWidth={1280}
              compositionHeight={720}
              style={{ width: '100%', height: '100%' }}
              controls
              acknowledgeRemotionLicense
            />
          </div>
        </div>
      </div>
    </div>
  )
}