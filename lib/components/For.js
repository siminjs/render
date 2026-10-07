import {createMemo ,createImmediateEffect ,getScope ,dispose ,callBy} from '@siminjs/reaction'

import {env} from '../env.js'

import {$ ,retrieveNodes ,rawPropsSymbol} from '../index.js'

/**
 * https://github.com/ryansolid/dom-expressions/blob/main/packages/dom-expressions/src/reconcile.js
 * Slightly modified version of: https://github.com/WebReflection/udomdiff/blob/master/index.js
 */
function reconcileDOM (p, a, b) {
  let bLength = b.length,
    aEnd = a.length,
    bEnd = bLength,
    aStart = 0,
    bStart = 0,
    after = a[aEnd - 1].nextSibling,
    map = null

  while (aStart < aEnd || bStart < bEnd) {
    // common prefix
    if (a[aStart] === b[bStart]) {
      aStart++
      bStart++
      continue
    }
    // common suffix
    while (a[aEnd - 1] === b[bEnd - 1]) {
      aEnd--
      bEnd--
    }
    // append
    if (aEnd === aStart) {
      const node =
        bEnd < bLength
          ? bStart
            ? b[bStart - 1].nextSibling
            : b[bEnd - bStart]
          : after

      while (bStart < bEnd) p.insertBefore(b[bStart++], node)
    // remove
    } else if (bEnd === bStart) {
      while (aStart < aEnd) {
        if (!map || !map.has(a[aStart])) a[aStart].remove()
        aStart++
      }
    // swap backward
    } else if (a[aStart] === b[bEnd - 1] && b[bStart] === a[aEnd - 1]) {
      const node = a[--aEnd].nextSibling
      p.insertBefore(b[bStart++], a[aStart++].nextSibling)
      p.insertBefore(b[--bEnd], node)

      a[aEnd] = b[bEnd]
    // fallback to map
    } else {
      if (!map) {
        map = new Map()
        let i = bStart

        while (i < bEnd) map.set(b[i], i++)
      }

      const index = map.get(a[aStart])
      if (index != null) {
        if (bStart < index && index < bEnd) {
          let i = aStart,
            sequence = 1,
            t

          while (++i < aEnd && i < bEnd) {
            if ((t = map.get(a[i])) == null || t !== index + sequence) break
            sequence++
          }

          if (sequence > index - bStart) {
            const node = a[aStart]
            while (bStart < index) p.insertBefore(b[bStart++], node)
          } else p.replaceChild(b[bStart++], a[aStart++])
        } else aStart++
      } else a[aStart++].remove()
    }
  }
}

var tmpFragment = env.createFragment()

function Index ({children ,each}) {
  var
    scope = getScope()

    ,memoSignals = [] ,childrenScopes = []

    ,startPoint ,endPoint

  createImmediateEffect(prev => {
    var
      next = each()

      ,parentNode = startPoint && env.getParent(startPoint)

      ,parentNodes = parentNode && env.getChildNodes(parentNode)

      ,newParentNodes = parentNodes && [...parentNodes]

      ,startIndex = newParentNodes && (newParentNodes.indexOf(startPoint) + 1)

    callBy(scope ,() => (
      ((next.length >= prev.length) ? next : prev).forEach(
        (v ,i ,_ ,get ,scp) => (
          (v = next[i])

          ,(get = memoSignals[i])

          ,(scp = childrenScopes[i])

          ,((v != undefined) && (v != null))
            ? !get && (
              (memoSignals[i] = (
                (get = createMemo(p => (
                  (p == undefined) && (memoSignals[i] = getScope())
  
                  ,each()[i]
                )))
                
                ,(get.scope = memoSignals[i])
                
                ,get
              ))

              ,createImmediateEffect(n => (
                childrenScopes.push(getScope())

                ,env.append(tmpFragment ,(n = $.html`${children.bind(undefined ,get ,i)}`))
      
                ,n
              ))
            )
            : (dispose(scp) ,dispose(get.scope) ,(memoSignals[i] = childrenScopes[i] = undefined))
        )
      )
    ))

    for (
      var idx = memoSignals.length - 1 ;idx >= 0 ;idx--
    ) !memoSignals[idx] && (memoSignals.splice(idx ,1) ,childrenScopes.splice(idx ,1))

    if (parentNode && (next.length != prev.length)) (
      newParentNodes.splice(
        startIndex
        
        ,newParentNodes.indexOf(endPoint) - startIndex

        ,...childrenScopes.map(({value}) => (
          Array.isArray(value) ? retrieveNodes(value[0] ,value[value.length - 1]) : value
        ))
      )

      ,reconcileDOM(parentNode ,parentNodes ,newParentNodes)
    )

    return next
  } ,[])

  return [
    (startPoint = env.createMarker())

    ,...childrenScopes.map(({value}) => value)

    ,(endPoint = env.createMarker())
  ]
}

export function For ({children ,each /*,keyed */,[rawPropsSymbol]: rawProps}) {
  if (!rawProps.keyed) return Index({children ,each})
}
