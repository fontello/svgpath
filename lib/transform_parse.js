'use strict'

var Matrix = require('./matrix')

function isDigit (code) {
  return code >= 48 && code <= 57
}

function isSpace (code) {
  return code === 0x20 || code === 0x09 || code === 0x0A || code === 0x0D
}

function skipSpaces (state) {
  while (state.index < state.str.length && isSpace(state.str.charCodeAt(state.index))) {
    state.index++
  }
}

function scanDigits (state) {
  var start = state.index
  while (state.index < state.str.length && isDigit(state.str.charCodeAt(state.index))) state.index++
  return state.index - start
}

function scanNumber (state) {
  var str = state.str
  var start = state.index
  var ch = str.charCodeAt(start)
  if (ch === 0x2B/* + */ || ch === 0x2D/* - */) state.index++

  var digits = scanDigits(state)
  ch = (state.index < str.length) ? str.charCodeAt(state.index) : 0
  if (ch === 0x2E/* . */) {
    state.index++
    digits += scanDigits(state)
    ch = (state.index < str.length) ? str.charCodeAt(state.index) : 0
  }
  if (!digits) return NaN

  if (ch === 0x65/* e */ || ch === 0x45/* E */) {
    state.index++
    ch = (state.index < str.length) ? str.charCodeAt(state.index) : 0
    if (ch === 0x2B/* + */ || ch === 0x2D/* - */) state.index++
    if (!scanDigits(state)) return NaN
  }

  return +str.slice(start, state.index)
}

function appendTransform (matrix, cmd, params) {
  // If params count is not correct - ignore command
  switch (cmd) {
    case 'matrix':
      if (params.length === 6) {
        matrix.matrix(params)
      }
      return

    case 'scale':
      if (params.length === 1) {
        matrix.scale(params[0], params[0])
      } else if (params.length === 2) {
        matrix.scale(params[0], params[1])
      }
      return

    case 'rotate':
      if (params.length === 1) {
        matrix.rotate(params[0], 0, 0)
      } else if (params.length === 3) {
        matrix.rotate(params[0], params[1], params[2])
      }
      return

    case 'translate':
      if (params.length === 1) {
        matrix.translate(params[0], 0)
      } else if (params.length === 2) {
        matrix.translate(params[0], params[1])
      }
      return

    case 'skewX':
      if (params.length === 1) {
        matrix.skewX(params[0])
      }
      return

    case 'skewY':
      if (params.length === 1) {
        matrix.skewY(params[0])
      }
      return
  }
}

function consumeTransform (state, matrix) {
  var str = state.str
  var start = state.index
  var params = []
  var ch

  // Read the whole name, including unknown ones like scale3d.
  while (state.index < str.length) {
    ch = str.charCodeAt(state.index)
    if (ch === 0x28/* ( */ || ch === 0x2C/* , */ || isSpace(ch)) break
    state.index++
  }
  var cmd = str.slice(start, state.index)

  skipSpaces(state)
  if (state.index >= str.length || str.charCodeAt(state.index) !== 0x28/* ( */) return true
  state.index++

  // No transform takes more than six parameters.
  while (params.length < 6) {
    skipSpaces(state)
    if (state.index >= str.length) return false
    var value = scanNumber(state)
    if (!isFinite(value)) break
    params.push(value)

    skipSpaces(state)
    if (state.index >= str.length) return false
    ch = str.charCodeAt(state.index)
    if (ch === 0x29/* ) */) {
      state.index++
      appendTransform(matrix, cmd, params)
      return true
    }
    if (ch === 0x2C/* , */) state.index++
  }

  // Skip the malformed transform and continue after its closing parenthesis.
  var end = str.indexOf(')', state.index)
  if (end < 0) return false
  state.index = end + 1
  return true
}

module.exports = function transformParse (transformString) {
  var state = { str: transformString, index: 0 }
  var matrix = new Matrix()

  skipSpaces(state)
  while (state.index < state.str.length) {
    if (!consumeTransform(state, matrix)) break

    skipSpaces(state)
    while (state.index < state.str.length && state.str.charCodeAt(state.index) === 0x2C/* , */) {
      state.index++
      skipSpaces(state)
    }
  }

  return matrix
}
