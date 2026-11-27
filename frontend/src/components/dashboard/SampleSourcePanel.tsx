import { Play, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { SectionPanel } from '../common/SectionPanel'

const videoUrl = `${import.meta.env.BASE_URL}sample-source.mp4`
const posterUrl = `${import.meta.env.BASE_URL}sample-source.webp`

export function SampleSourcePanel() {
  const previewRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [playbackFailed, setPlaybackFailed] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    return () => video?.pause()
  }, [])

  const openPlayer = () => {
    const dialog = dialogRef.current!
    const video = videoRef.current!
    setPlaybackFailed(false)
    dialog.showModal()
    if (video.error) video.load()
    video.currentTime = 0
    void video.play().catch((error: DOMException) => {
      if (dialog.open && error.name !== 'AbortError') setPlaybackFailed(true)
    })
  }

  const closePlayer = () => dialogRef.current?.close()

  const onPlayerClosed = () => {
    videoRef.current?.pause()
    previewRef.current?.focus({ preventScroll: true })
  }

  return (
    <SectionPanel title="样本来源">
      <button
        ref={previewRef}
        type="button"
        className="sample-source-preview"
        aria-label="播放样本来源视频"
        aria-haspopup="dialog"
        onClick={openPlayer}
      >
        <img src={posterUrl} alt="" width={1280} height={720} />
        <span className="sample-source-play"><Play size={25} fill="currentColor" aria-hidden="true" /></span>
      </button>
      <dialog
        ref={dialogRef}
        className="sample-source-dialog"
        aria-label="样本来源视频"
        onClose={onPlayerClosed}
      >
        <div className="sample-source-player">
          <button type="button" className="sample-source-close" aria-label="关闭样本来源视频" onClick={closePlayer}>
            <X size={23} aria-hidden="true" />
          </button>
          <video
            ref={videoRef}
            src={videoUrl}
            poster={posterUrl}
            aria-label="样本来源视频"
            preload="none"
            playsInline
            controls
            controlsList="nofullscreen"
            onEnded={closePlayer}
            onError={() => setPlaybackFailed(true)}
          />
          {playbackFailed && <p className="sample-source-error" role="alert">视频暂时无法播放，请关闭后重试。</p>}
        </div>
      </dialog>
    </SectionPanel>
  )
}
