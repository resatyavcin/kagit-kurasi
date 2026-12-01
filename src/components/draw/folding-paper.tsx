"use client"

import { useLayoutEffect, useRef } from "react"
import { foldPose, MOTION, type Flight } from "@/lib/paper-motion"
import styles from "./paper-draw.module.css"

// Deliberately contains no text: writing stays inside the folded paper and is
// rendered only when the reveal has completely finished.
export function FoldingPaper({ opening, flight, reducedMotion }: {
  opening: boolean
  flight: Flight
  reducedMotion: boolean
}) {
  const root = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const element = root.current
    if (!element) return
    const duration = opening ? MOTION.unfolding : MOTION.folding
    const started = performance.now()
    let frame = 0

    function paint(now: number) {
      if (!element) return
      const progress = reducedMotion ? 1 : Math.min(1, (now - started) / duration)
      const pose = foldPose(progress, opening)
      const lift = reducedMotion ? 0 : Math.sin(pose.travel * Math.PI) * -38
      element.style.transform = `translate3d(${flight.x * pose.travel}px, ${flight.y * pose.travel + lift}px, 0) scale(${1 + (flight.scale - 1) * pose.travel}) rotate(${flight.angle * pose.travel}deg)`
      element.style.setProperty("--first-fold", `${pose.first}deg`)
      element.style.setProperty("--second-fold", `${-pose.second}deg`)
      element.style.setProperty("--center-x", `${pose.x}%`)
      element.style.setProperty("--center-y", `${pose.y}%`)
      element.style.setProperty("--first-shade", `${pose.firstShade}`)
      element.style.setProperty("--second-shade", `${pose.secondShade}`)
      if (progress < 1) frame = requestAnimationFrame(paint)
    }

    paint(started)
    return () => cancelAnimationFrame(frame)
  }, [opening, flight, reducedMotion])

  return (
    <div ref={root} className={`${styles.movingPaper} ${opening ? styles.openingPaper : ""}`} aria-hidden="true">
      <div className={styles.foldSheet}>
        {["top", "bottom"].map((row) => (
          <div key={row} className={`${styles.paperRow} ${row === "top" ? styles.topRow : styles.bottomRow}`}>
            {["left", "right"].map((column) => (
              <div key={column} className={`${styles.paperCell} ${column === "left" ? styles.leftCell : styles.rightCell}`}>
                <div className={styles.paperFace} />
                <div className={`${styles.paperFace} ${styles.paperBack}`} />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
