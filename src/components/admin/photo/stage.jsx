"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Arrow, Ellipse, Group, Image as Picture, Label, Layer, Line, Rect, Shape, Stage, Tag, Text, Transformer } from "react-konva";
import { makeCanvas } from "@/lib/media/canvas";

const SMALLEST = 24;
/** Light and dark squares, the usual sign for "see-through". */
let pattern;
const squares = () => (pattern ??= makeCanvas(24, 24, (c) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, 24, 24); c.fillStyle = "#cfd4da"; c.fillRect(0, 0, 12, 12); c.fillRect(12, 12, 12, 12); }));
const clamp = (n, low, high) => Math.min(high, Math.max(low, n));

/** One thing on top of the photo. Sizes are in dots of the photo, so that the saved photo is as sharp as the preview. */
function Mark({ mark, active, onPick, onChange }) {
  const common = {
    id: mark.id, x: mark.x, y: mark.y, rotation: mark.rotation ?? 0, opacity: mark.opacity ?? 1, draggable: active,
    onMouseDown: active ? onPick : undefined, onTouchStart: active ? onPick : undefined,
    onDragEnd: (e) => onChange({ x: e.target.x(), y: e.target.y() }),
    onTransformEnd: (e) => {
      const node = e.target, by = Math.max(0.02, Math.abs(node.scaleX())), down = Math.max(0.02, Math.abs(node.scaleY()));
      node.scale({ x: 1, y: 1 });
      const place = { x: node.x(), y: node.y(), rotation: node.rotation() };
      if (mark.type === "text") return onChange({ ...place, size: Math.max(6, mark.size * by) });
      if (mark.points) return onChange({ ...place, points: mark.points.map((n, i) => n * (i % 2 ? down : by)) });
      onChange({ ...place, width: mark.width * by, height: mark.height * down });
    },
  };
  const line = { stroke: mark.colour, strokeWidth: mark.thick, hitStrokeWidth: Math.max(mark.thick ?? 0, 30) };
  switch (mark.type) {
    case "text": return (
      <Label {...common}>
        {mark.backing && <Tag fill={mark.backing} cornerRadius={mark.size * 0.18} />}
        <Text text={mark.text || " "} fontSize={mark.size} fontFamily={mark.font} fontStyle={mark.bold ? "bold" : "normal"} align={mark.align} padding={mark.size * 0.28} lineHeight={1.2} fill={mark.colour} fillAfterStrokeEnabled stroke={mark.edge || undefined} strokeWidth={mark.edge ? mark.size * 0.12 : 0} lineJoin="round" />
      </Label>
    );
    case "arrow": return <Arrow {...common} {...line} points={mark.points} fill={mark.colour} pointerLength={mark.thick * 3.2} pointerWidth={mark.thick * 3.2} lineCap="round" />;
    case "line": case "pen": return <Line {...common} {...line} points={mark.points} lineCap="round" lineJoin="round" tension={mark.type === "pen" ? 0.35 : 0} />;
    case "box": return <Rect {...common} {...(mark.filled ? { fill: mark.colour } : line)} width={mark.width} height={mark.height} cornerRadius={mark.round ?? 0} strokeScaleEnabled={false} />;
    case "circle": return <Ellipse {...common} {...(mark.filled ? { fill: mark.colour } : line)} radiusX={mark.width / 2} radiusY={mark.height / 2} strokeScaleEnabled={false} />;
    case "picture": return <Picture {...common} image={mark.image} width={mark.width} height={mark.height} />;
    default: return null;
  }
}

/** The frame that is kept when cropping. */
function Crop({ crop, width, height, ratio, scale, onChange }) {
  const box = useRef(null), handles = useRef(null);
  useEffect(() => { handles.current.nodes([box.current]); handles.current.getLayer()?.batchDraw(); }, []);
  useEffect(() => { handles.current.forceUpdate(); }, [crop, scale]);
  const thirds = [1 / 3, 2 / 3];
  return (
    <>
      <Shape listening={false} fill="rgba(0,0,0,0.6)" fillRule="evenodd" sceneFunc={(c, shape) => { c.beginPath(); c.rect(0, 0, width, height); c.rect(crop.x, crop.y, crop.width, crop.height); c.fillShape(shape); }} />
      <Rect
        ref={box} {...crop} fill="rgba(0,0,0,0.001)" stroke="#ffffff" strokeWidth={2} strokeScaleEnabled={false} draggable
        onDragMove={(e) => { const node = e.target; node.position({ x: clamp(node.x(), 0, width - crop.width), y: clamp(node.y(), 0, height - crop.height) }); onChange({ ...crop, x: node.x(), y: node.y() }); }}
        onTransform={(e) => {
          const node = e.target, next = { x: node.x(), y: node.y(), width: node.width() * node.scaleX(), height: node.height() * node.scaleY() };
          node.scale({ x: 1, y: 1 });
          onChange(next);
        }}
      />
      {thirds.flatMap((t) => [
        <Line key={`v${t}`} listening={false} points={[crop.x + crop.width * t, crop.y, crop.x + crop.width * t, crop.y + crop.height]} stroke="rgba(255,255,255,0.55)" strokeWidth={1} strokeScaleEnabled={false} />,
        <Line key={`h${t}`} listening={false} points={[crop.x, crop.y + crop.height * t, crop.x + crop.width, crop.y + crop.height * t]} stroke="rgba(255,255,255,0.55)" strokeWidth={1} strokeScaleEnabled={false} />,
      ])}
      <Transformer
        ref={handles} rotateEnabled={false} flipEnabled={false} keepRatio={Boolean(ratio)} ignoreStroke anchorSize={18} anchorCornerRadius={9} anchorFill="#ffffff" anchorStroke="#1060b0" borderEnabled={false}
        enabledAnchors={ratio ? ["top-left", "top-right", "bottom-left", "bottom-right"] : undefined}
        boundBoxFunc={(before, after) => {
          // These boxes are in dots of the screen.
          const o = box.current.getParent().getAbsoluteTransform().point({ x: 0, y: 0 }), slack = 0.5;
          const out = after.x < o.x - slack || after.y < o.y - slack || after.x + after.width > o.x + width * scale + slack || after.y + after.height > o.y + height * scale + slack;
          return out || after.width < SMALLEST || after.height < SMALLEST ? before : after;
        }}
      />
    </>
  );
}

/**
 * Shows the photo and whatever the current tool puts on it. Two fingers, the wheel or the buttons bring it closer.
 * `brush` is { canvas, size, colour, erase, onStroke }: strokes are drawn on that canvas, as big as the photo.
 */
export function PhotoStage({ shown, width, height, angle = 0, mirror, crop, ratio, onCrop, marks, picked, onPick, onMark, pen, onPen, brush, hand, marksRef, label }) {
  const holder = useRef(null), handles = useRef(null), stage = useRef(null);
  const [room, setRoom] = useState(null);
  const [view, setView] = useState({ zoom: 1, x: 0, y: 0 });
  const [pointer, setPointer] = useState(null);
  const [drawn, setDrawn] = useState(null);
  const act = useRef(null), fingers = useRef(null), overlay = useRef(null);

  useLayoutEffect(() => {
    const watch = new ResizeObserver(([{ contentRect }]) => setRoom({ width: Math.floor(contentRect.width), height: Math.floor(contentRect.height) }));
    watch.observe(holder.current);
    return () => watch.disconnect();
  }, []);

  const edge = 18;
  const fit = room ? Math.min((room.width - edge * 2) / width, (room.height - edge * 2) / height) : 1;
  const scale = fit * view.zoom;
  const hold = useCallback((v) => {
    if (!room) return v;
    const give = (space, size) => Math.max(0, (size * fit * v.zoom - space) / 2 + edge);
    return { ...v, x: clamp(v.x, -give(room.width, width), give(room.width, width)), y: clamp(v.y, -give(room.height, height), give(room.height, height)) };
  }, [room, fit, width, height]);
  const left = room ? (room.width - width * scale) / 2 + view.x : 0, top = room ? (room.height - height * scale) / 2 + view.y : 0;

  /** Comes closer, while the spot under the pointer stays where it is. */
  const closer = (by, at = { x: room.width / 2, y: room.height / 2 }) => setView((v) => {
    const zoom = clamp(v.zoom * by, 1, 10), real = zoom / v.zoom;
    const cx = room.width / 2 + v.x, cy = room.height / 2 + v.y;
    return hold({ zoom, x: v.x + (cx - at.x) * (real - 1), y: v.y + (cy - at.y) * (real - 1) });
  });

  useEffect(() => {
    if (!handles.current) return;
    const node = picked && !hand && stage.current?.findOne(`#${picked}`);
    handles.current.nodes(node ? [node] : []);
  }, [picked, marks, hand, room]);

  const spot = () => { const at = stage.current.getPointerPosition(); return at && { x: (at.x - left) / scale, y: (at.y - top) / scale }; };

  function stroke(from, to) {
    const c = brush.canvas.getContext("2d");
    c.globalCompositeOperation = brush.erase ? "destination-out" : "source-over";
    c.strokeStyle = brush.colour;
    c.lineWidth = brush.size;
    c.lineCap = c.lineJoin = "round";
    c.beginPath();
    c.moveTo(from.x, from.y);
    c.lineTo(to.x + 0.01, to.y);
    c.stroke();
    overlay.current?.getLayer().batchDraw();
  }

  function down(e) {
    const touches = e.evt.touches;
    if (touches?.length > 1) {
      // The second finger means "closer", not "paint".
      if (act.current?.kind === "pen") setDrawn(null);
      act.current = null;
      return;
    }
    const at = spot();
    if (!at) return;
    const moves = hand || (!brush && !pen && !crop && !marks?.length);
    if (moves) { const p = stage.current.getPointerPosition(); act.current = { kind: "move", p, view }; return; }
    if (brush) { act.current = { kind: "brush", at, moved: false }; stroke(at, at); setPointer(at); return; }
    if (pen) { act.current = { kind: "pen", points: [at.x, at.y] }; setDrawn([at.x, at.y]); return; }
    if (e.target === stage.current || e.target.name() === "photo") onPick?.(null);
  }

  function move(e) {
    const touches = e.evt.touches;
    if (touches?.length === 2) {
      e.evt.preventDefault();
      const box = holder.current.getBoundingClientRect();
      const [a, b] = [touches[0], touches[1]].map((t) => ({ x: t.clientX - box.left, y: t.clientY - box.top }));
      const now = { far: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, before = fingers.current;
      fingers.current = now;
      if (!before) return;
      closer(now.far / before.far, now);
      setView((v) => hold({ ...v, x: v.x + now.x - before.x, y: v.y + now.y - before.y }));
      return;
    }
    const at = spot();
    if (brush && at) setPointer(at);
    const doing = act.current;
    if (!doing || !at) return;
    if (doing.kind === "move") { const p = stage.current.getPointerPosition(); setView(hold({ ...doing.view, x: doing.view.x + p.x - doing.p.x, y: doing.view.y + p.y - doing.p.y })); return; }
    if (doing.kind === "brush") { stroke(doing.at, at); doing.at = at; return; }
    doing.points.push(at.x, at.y);
    setDrawn([...doing.points]);
  }

  function up() {
    fingers.current = null;
    const doing = act.current;
    act.current = null;
    if (doing?.kind === "brush") brush.onStroke?.();
    if (doing?.kind === "pen") { setDrawn(null); if (doing.points.length > 3) onPen(doing.points); }
  }

  // A stroke that ends outside the photo ends too.
  const ended = useRef(up);
  useEffect(() => { ended.current = up; });
  useEffect(() => { const end = () => ended.current(); window.addEventListener("pointerup", end); window.addEventListener("pointercancel", end); return () => { window.removeEventListener("pointerup", end); window.removeEventListener("pointercancel", end); }; }, []);

  // A turned photo is made a little bigger, so that no empty corners show.
  const turn = (Math.abs(angle) * Math.PI) / 180;
  const grow = Math.cos(turn) + Math.sin(turn) * Math.max(width / height, height / width);
  const ring = brush ? brush.size / 2 : 0;
  return (
    <div ref={holder} className="pe-stage" role="img" aria-label={label} style={{ cursor: hand || (!brush && !pen && !marks && !crop) ? "grab" : brush ? "none" : pen ? "crosshair" : undefined }}>
      {room && room.width > 40 && (
        <Stage ref={stage} width={room.width} height={room.height} onMouseDown={down} onTouchStart={down} onMouseMove={move} onTouchMove={move} onMouseLeave={() => setPointer(null)} onWheel={(e) => { e.evt.preventDefault(); closer(e.evt.deltaY < 0 ? 1.15 : 1 / 1.15, stage.current.getPointerPosition()); }}>
          <Layer>
            <Group x={left} y={top} scaleX={scale} scaleY={scale} clipX={0} clipY={0} clipWidth={width} clipHeight={height}>
              <Rect name="photo" width={width} height={height} fillPatternImage={squares()} fillPatternScale={{ x: 1 / scale, y: 1 / scale }} />
              <Picture name="photo" image={shown} x={width / 2} y={height / 2} offsetX={width / 2} offsetY={height / 2} width={width} height={height} rotation={angle} scaleX={grow * (mirror ? -1 : 1)} scaleY={grow} />
              {brush?.show !== false && brush && <Picture ref={overlay} listening={false} image={brush.canvas} width={width} height={height} opacity={0.5} />}
            </Group>
            <Group ref={marksRef} x={left} y={top} scaleX={scale} scaleY={scale} clipX={0} clipY={0} clipWidth={width} clipHeight={height}>
              {marks?.map((mark) => <Mark key={mark.id} mark={mark} active={!pen && !hand} onPick={() => onPick(mark.id)} onChange={(part) => onMark(mark.id, part)} />)}
              {drawn && <Line listening={false} points={drawn} stroke={pen.colour} strokeWidth={pen.thick} lineCap="round" lineJoin="round" tension={0.35} />}
            </Group>
          </Layer>
          <Layer>
            {crop && <Group x={left} y={top} scaleX={scale} scaleY={scale}><Crop crop={crop} width={width} height={height} ratio={ratio} scale={scale} onChange={onCrop} /></Group>}
            {marks && <Transformer ref={handles} rotateAnchorOffset={28} anchorSize={16} anchorCornerRadius={8} anchorFill="#ffffff" anchorStroke="#1060b0" borderStroke="#1060b0" flipEnabled={false} keepRatio={["text", "picture"].includes(marks.find((m) => m.id === picked)?.type)} enabledAnchors={marks.find((m) => m.id === picked)?.type === "text" ? ["top-left", "top-right", "bottom-left", "bottom-right"] : undefined} />}
            {brush && pointer && !hand && [["#000000", 3], ["#ffffff", 1.5]].map(([colour, thick]) => <Ellipse key={colour} listening={false} x={left + pointer.x * scale} y={top + pointer.y * scale} radiusX={ring * scale} radiusY={ring * scale} stroke={colour} strokeWidth={thick} />)}
          </Layer>
        </Stage>
      )}
      <div className="pe-zoom">
        <button type="button" aria-label="Further away" disabled={view.zoom <= 1} onClick={() => closer(1 / 1.4)}>−</button>
        <button type="button" aria-label="Show the whole photo" onClick={() => setView({ zoom: 1, x: 0, y: 0 })}>{Math.round(view.zoom * 100)}%</button>
        <button type="button" aria-label="Closer" disabled={view.zoom >= 10} onClick={() => closer(1.4)}>+</button>
      </div>
    </div>
  );
}
