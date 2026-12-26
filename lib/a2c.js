// Convert an arc to a sequence of cubic bézier curves
//
'use strict'

module.exports = function a2c (x1, y1, x2, y2, fa, fs, rx, ry, phi) {
  if ((x1 === x2 && y1 === y2) || rx === 0 || ry === 0) {
    return []
  }

  rx = Math.abs(rx)
  ry = Math.abs(ry)

  var rad = phi * Math.PI / 180
  var sin_phi = Math.sin(rad)
  var cos_phi = Math.cos(rad)

  // Rotate the half-chord into the ellipse's coordinate system.
  var x2p = (cos_phi*(x2-x1) + sin_phi*(y2-y1)) / 2
  var y2p = (-sin_phi*(x2-x1) + cos_phi*(y2-y1)) / 2

  // On the unit circle the half-chord length is sin(sweep/2).
  // If the radii are too small the chord becomes a diameter.
  var nx = x2p / rx
  var ny = y2p / ry
  var lambda = Math.min(1, nx*nx + ny*ny)
  var sweep = 2 * Math.atan2(Math.sqrt(lambda), Math.sqrt(1 - lambda))
  if (fa) sweep = 2 * Math.PI - sweep
  if (!fs) sweep = -sweep

  // Split the arc into segments of at most 90 degrees.
  var segments = Math.max(Math.ceil(Math.abs(sweep) / (Math.PI / 2)), 1)
  var step = sweep / segments

  // Undo only the stretch along the longer axis. Keeping the circle's
  // radius r preserves the chord direction even for very large radii.
  var r = Math.min(rx, ry)
  var sx = rx / r
  var sy = ry / r
  var hx = x2p / sx
  var hy = y2p / sy

  if (segments > 1) {
    // Scale before squaring so very short chords keep their direction.
    var scale = Math.max(Math.abs(hx), Math.abs(hy))
    var px = hx / scale
    var py = hy / scale
    var halfChord = scale * Math.sqrt(px*px + py*py)

    // Enlarge the circle if needed, then scale the chord to one segment.
    var length = Math.max(r, halfChord) * Math.sin(Math.abs(step) / 2)
    hx = hx / halfChord * length
    hy = hy / halfChord * length
  }

  // Map vectors on the circle back to the original ellipse.
  var a = cos_phi * sx
  var b = sin_phi * sx
  var c = -sin_phi * sy
  var d = cos_phi * sy

  // The usual tangent handles have length 4/3 * tan(step/4) on the unit
  // circle. Project each onto the chord and its perpendicular so we can
  // work from the endpoints even when the center is very far away.
  var t = Math.tan(step / 4)
  var along = (1 - t*t) / 3 // fraction of the chord from each end
  var across = 4/3 * t      // signed offset in half-chord lengths
  var result = []

  for (var i = 0; i < segments; i++) {
    // The segment chords are rotated symmetrically about the full chord.
    var angle = (i - (segments-1)/2) * step
    var cos = Math.cos(angle)
    var sin = Math.sin(angle)
    var u = cos*hx - sin*hy
    var v = sin*hx + cos*hy

    // Use the original endpoint for the last segment to avoid rounding drift.
    var x = i === segments - 1 ? x2 : x1 + 2*(a*u + c*v)
    var y = i === segments - 1 ? y2 : y1 + 2*(b*u + d*v)
    var dx = along * (x - x1)
    var dy = along * (y - y1)
    var ox = across * (a*v - c*u)
    var oy = across * (b*v - d*u)

    result.push([x1, y1, x1 + dx + ox, y1 + dy + oy, x - dx + ox, y - dy + oy, x, y])
    x1 = x
    y1 = y
  }
  return result
}
