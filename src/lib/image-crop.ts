type Size = { w: number; h: number };
type Point = { x: number; y: number };

/** Pan, preview and canvas all use source pixels, independent of the screen size. */
export function imageCrop(image: Size, aspect: number, zoom: number, offset: Point) {
  const w = Math.min(image.w, image.h * aspect) / zoom;
  const h = w / aspect;
  const dx = Math.max(0, (image.w - w) / 2);
  const dy = Math.max(0, (image.h - h) / 2);
  const pan = {
    x: Math.min(dx, Math.max(-dx, offset.x)),
    y: Math.min(dy, Math.max(-dy, offset.y)),
  };
  const x = dx - pan.x;
  const y = dy - pan.y;
  return {
    x, y, w, h, pan,
    preview: {
      left: `${-100 * x / w}%`,
      top: `${-100 * y / h}%`,
      width: `${100 * image.w / w}%`,
      height: `${100 * image.h / h}%`,
    },
  };
}

export function cropDrag(crop: Size, frame: { width: number; height: number }, delta: Point) {
  return { x: delta.x * crop.w / frame.width, y: delta.y * crop.h / frame.height };
}
