import { app, BrowserWindow, ipcMain } from 'electron'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { spawn, execSync } from 'child_process'
import { writeFileSync, existsSync } from 'fs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

function getNpxPath(): string {
  const candidates = [
    '/usr/local/bin/npx',
    '/usr/bin/npx',
    '/opt/homebrew/bin/npx',
    '/opt/local/bin/npx',
  ]
  for (const candidate of candidates) {
    try {
      execSync(`test -f ${candidate}`)
      return candidate
    } catch {}
  }
  try {
    return execSync('which npx').toString().trim()
  } catch {}
  return 'npx'
}

function generateComposition(props: any): string {
  const { items, bgColor, textColor, accentColor, fontFamily, speed } = props
  return `
import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion';

const items = ${JSON.stringify(items)};

export const MyComposition = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: '${bgColor}', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0 80px', fontFamily: "${fontFamily}" }}>
      <p style={{ color: '#888', fontSize: 28, marginBottom: 32, letterSpacing: 6, opacity: interpolate(frame, [0, ${20 / speed}], [0, 1], { extrapolateRight: 'clamp' }) }}>
        이 영상 끝까지 보시면
      </p>
      <div style={{ width: 96, height: 2, backgroundColor: '${accentColor}', marginBottom: 48, opacity: interpolate(frame, [10, ${30 / speed}], [0, 1], { extrapolateRight: 'clamp' }) }} />
      {items.map((item, i) => {
        const delay = (20 + i * 25) / ${speed};
        const opacity = interpolate(frame, [delay, delay + ${20 / speed}], [0, 1], { extrapolateRight: 'clamp' });
        const translateY = interpolate(frame, [delay, delay + ${20 / speed}], [30, 0], { extrapolateRight: 'clamp' });
        return (
          <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 24, marginBottom: 32, width: '100%', maxWidth: 760, opacity, transform: \`translateY(\${translateY}px)\` }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', border: \`2px solid ${accentColor}\`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <span style={{ color: '${accentColor}', fontWeight: 'bold', fontSize: 18 }}>{item.num}</span>
            </div>
            <div>
              <p style={{ color: '${textColor}', fontWeight: 'bold', fontSize: 32, margin: 0 }}>{item.title}</p>
              <p style={{ color: '${accentColor}', fontSize: 22, margin: '4px 0 0 0' }}>{item.sub}</p>
            </div>
          </div>
        );
      })}
      <p style={{ color: '${textColor}', fontWeight: 'bold', fontSize: 40, marginTop: 32, opacity: interpolate(frame, [${90 / speed}, ${110 / speed}], [0, 1], { extrapolateRight: 'clamp' }) }}>
        자, 시작할게요
      </p>
    </AbsoluteFill>
  );
};
`
}

function generateRootTsx(durationInFrames: number): string {
  return `
import './index.css';
import { Composition } from 'remotion';
import { MyComposition } from './Composition';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MyComp"
        component={MyComposition}
        durationInFrames={${durationInFrames}}
        fps={30}
        width={1280}
        height={720}
      />
    </>
  );
};
`
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    title: 'Remotion Video Maker',
    webPreferences: {
      preload: join(app.getAppPath(), 'dist-electron', 'preload.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
    }
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL)
  } else {
    win.loadFile(join(__dirname, '../dist/index.html'))
  }
}

app.whenReady().then(() => {
  ipcMain.handle('render-video', async (_event, props) => {
    try {
      const { items, speed } = props
      const projectPath = join(app.getPath('home'), 'my-video')
      const outputPath = join(app.getPath('home'), 'Desktop', 'output.mp4')

      // my-video 폴더 없으면 오류
      if (!existsSync(projectPath)) {
        return { success: false, error: 'my-video 폴더가 없어요. 터미널에서 npx create-video@latest 를 실행해주세요.' }
      }

      // Composition.tsx 자동 생성
      const compositionPath = join(projectPath, 'src', 'Composition.tsx')
      writeFileSync(compositionPath, generateComposition(props))

      // Root.tsx 자동 생성
      const durationInFrames = Math.ceil((110 + items.length * 25) / speed) + 30
      const rootPath = join(projectPath, 'src', 'Root.tsx')
      writeFileSync(rootPath, generateRootTsx(durationInFrames))

      const npxPath = getNpxPath()

      return await new Promise((resolve) => {
        const proc = spawn(npxPath, [
          'remotion', 'render', 'MyComp', outputPath,
        ], {
          cwd: projectPath,
          shell: true,
          env: {
            ...process.env,
            PATH: '/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin'
          }
        })

        let errorLog = ''
        proc.stderr.on('data', (data) => {
          errorLog += data.toString()
        })

        proc.on('close', (code) => {
          if (code === 0) {
            resolve({ success: true, path: outputPath })
          } else {
            resolve({ success: false, error: errorLog })
          }
        })
      })
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  createWindow()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})