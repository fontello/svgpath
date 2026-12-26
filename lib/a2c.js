// Convert an arc to a sequence of cubic bézier curves
//
'use strict'

var TAU = Math.PI * 2

// sin^2(theta / 2) for theta = PI / 1e6, same threshold as Skia's `SkPathBuilder::arcTo`.
// Arcs with smaller sweep angle are emitted as lines. (skbug.com/9272)
// https://github.com/google/skia/blob/cc4c54f752ba51ba18cad1104a9833fdaaa0251e/src/core/SkPathBuilder.cpp#L638-L644
var TINY_LAMBDA = Math.pow(Math.sin(Math.PI / 2e6), 2)

//
// Approximate one unit arc segment with bézier curves,
// see http://math.stackexchange.com/questions/873224
//
function approximate_unit_arc (theta1, delta_theta) {
  var alpha = 4/3 * Math.tan(delta_theta/4)

  var x1 = Math.cos(theta1)
  var y1 = Math.sin(theta1)
  var x2 = Math.cos(theta1 + delta_theta)
  var y2 = Math.sin(theta1 + delta_theta)

  return [x1, y1, x1 - y1*alpha, y1 + x1*alpha, x2 + y2*alpha, y2 - x2*alpha, x2, y2]
}

module.exports = function a2c (x1, y1, x2, y2, fa, fs, rx, ry, phi) {
  var sin_phi = Math.sin(phi * TAU / 360)
  var cos_phi = Math.cos(phi * TAU / 360)

  // Move the origin to the chord midpoint and align the axes with the ellipse.
  // See https://www.w3.org/TR/SVG2/implnote.html#ArcConversionEndpointToCenter
  //
  var x1p = cos_phi*(x1-x2)/2 + sin_phi*(y1-y2)/2
  var y1p = -sin_phi*(x1-x2)/2 + cos_phi*(y1-y2)/2

  if (x1p === 0 && y1p === 0) {
    // we're asked to draw line to itself
    return []
  }

  if (rx === 0 || ry === 0) {
    // one of the radii is zero
    return []
  }

  rx = Math.abs(rx)
  ry = Math.abs(ry)

  // On the unit circle, lambda is the squared half-chord length, sin^2(theta / 2).
  var lambda = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry)
  if (lambda > 1) {
    // Enlarge both radii until the chord is a diameter.
    var scale = Math.sqrt(lambda)
    rx *= scale
    ry *= scale
    lambda = 1
  }

  // Approximate tiny sweeps by a line to avoid losing precision
  // when translating the curve back from a distant center.
  if (!fa && lambda < TINY_LAMBDA) {
    return []
  }

  // The distance from the chord to the center is cot(theta / 2) times
  // the half-chord length. The flags select one of the two centers.
  var cot = Math.sqrt(1 - lambda) / Math.sqrt(lambda)
  var k = fa === fs ? -cot : cot
  var cxp = k * rx/ry * y1p
  var cyp = -k * ry/rx * x1p

  // Transform the center back to the original coordinate system.
  var cx = cos_phi*cxp - sin_phi*cyp + (x1+x2)/2
  var cy = sin_phi*cxp + cos_phi*cyp + (y1+y2)/2

  var theta1 = Math.atan2((y1p - cyp) / ry, (x1p - cxp) / rx)

  // Compute the smaller sweep from the chord. For nearly coincident
  // endpoints the dot product of the two radius vectors can round to 1.
  var delta_theta = 2 * Math.atan2(1, cot)
  if (fa) delta_theta = TAU - delta_theta
  if (!fs) delta_theta = -delta_theta

  // Split the arc into segments of at most 90 degrees.
  //
  var result = []
  var segments = Math.max(Math.ceil(Math.abs(delta_theta) / (TAU / 4)), 1)
  delta_theta /= segments

  for (var i = 0; i < segments; i++) {
    result.push(approximate_unit_arc(theta1, delta_theta))
    theta1 += delta_theta
  }

  // We have a bezier approximation of a unit circle,
  // now need to transform back to the original ellipse
  //
  var last_curve = result[result.length - 1]

  return result.map(function (curve) {
    for (var i = 0; i < curve.length; i += 2) {
      var x = curve[i + 0]
      var y = curve[i + 1]

      // scale
      x *= rx
      y *= ry

      // rotate
      var xp = cos_phi*x - sin_phi*y
      var yp = sin_phi*x + cos_phi*y

      // translate
      curve[i + 0] = xp + cx
      curve[i + 1] = yp + cy
    }

    // The final point should match the input point by definition. Replace it
    // to ensure that rounding errors in the above math don't cause problems.
    if (curve === last_curve) {
      curve[6] = x2
      curve[7] = y2
    }

    return curve
  })
}
