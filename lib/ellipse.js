'use strict'

// The precision used to consider an ellipse as a circle
//
var epsilon = 0.0000000001

// To convert degree in radians
//
var torad = Math.PI / 180

// Class constructor :
//  an ellipse centred at 0 with radii rx,ry and x - axis - angle ax.
//
function Ellipse (rx, ry, ax) {
  if (!(this instanceof Ellipse)) { return new Ellipse(rx, ry, ax) }
  this.rx = Math.abs(rx)
  this.ry = Math.abs(ry)
  this.ax = ax
  this.reflected = false
}

// Apply a linear transform m to the ellipse
// m is an array representing a matrix :
//    -         -
//   | m[0] m[2] |
//   | m[1] m[3] |
//    -         -
//
Ellipse.prototype.transform = function (m) {
  // Compute the determinant before rotating the ellipse axes, which can
  // hide a small scale factor. Normalize each column to keep products in range.
  var sx = Math.max(Math.abs(m[0]), Math.abs(m[1])) || 1
  var sy = Math.max(Math.abs(m[2]), Math.abs(m[3])) || 1
  var ad = (m[0] / sx) * (m[3] / sy)
  var bc = (m[1] / sx) * (m[2] / sy)
  var det = ad - bc

  // Rotations before and after a zero scale can leave a rounding error.
  if (Math.abs(det) <= 1e-15 * (Math.abs(ad) + Math.abs(bc))) {
    this.rx = this.ry = 0
    return this
  }
  this.reflected = det < 0

  // A = m * rotate(ax) * scale(rx, ry) maps the unit circle to the ellipse.
  var cos = Math.cos(this.ax * torad)
  var sin = Math.sin(this.ax * torad)
  var a = this.rx * (m[0]*cos + m[2]*sin)
  var b = this.rx * (m[1]*cos + m[3]*sin)
  var c = this.ry * (m[2]*cos - m[0]*sin)
  var d = this.ry * (m[3]*cos - m[1]*sin)

  // Normalize before squaring to avoid overflow and underflow.
  var scale = Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d)) || 1
  a /= scale
  b /= scale
  c /= scale
  d /= scale

  // The eigenvalues of A * transpose(A) are the squared radii.
  var J = a*a + c*c
  var K = b*b + d*d
  var L = a*b + c*d
  var sum = J + K
  var diff = Math.sqrt((J - K)*(J - K) + 4*L*L)

  // Compare the radii independently of the scale of the ellipse.
  if (diff <= epsilon * sum) {
    this.rx = this.ry = scale * Math.sqrt(sum / 2)
    this.ax = 0
    return this
  }

  // major * minor = |det(m)| * rx * ry. Restore the column scales and
  // divide the larger factor first to keep the smaller radius in range.
  var major = scale * Math.sqrt((sum + diff) / 2)
  var u = this.rx * sx
  var v = this.ry * sy
  var minor = Math.abs(det) * (Math.max(u, v) / major) * Math.min(u, v)

  // (J - K, 2L) = diff * (cos(2ax), sin(2ax)).
  this.ax = Math.atan2(2 * L, J - K) * 90 / Math.PI

  // Keep the angle in [0, 90] by swapping the axes if needed.
  if (this.ax >= 0) {
    this.rx = major
    this.ry = minor
  } else {
    this.ax += 90
    this.rx = minor
    this.ry = major
  }

  return this
}

Ellipse.prototype.isDegenerate = function () {
  return this.rx === 0 || this.ry === 0
}

module.exports = Ellipse
