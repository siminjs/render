import {errorBoundaryContext ,createSignal ,untrack} from '@siminjs/reaction'

import {Provider} from './Provider.js'
import {Show} from './Show.js'

import {$} from '../index.js'

var empty = Symbol()

export function ErrorBoundary ({children ,fallback}) {
  var
    [exception ,setException] = createSignal(empty)

    ,reset = () => setException(empty)

    ,ctx = {
      exception ,reset
      
      ,throw (e) {(untrack(exception) == empty) && setException(e)}
    }

  return $.h(Provider ,{context: errorBoundaryContext ,value: ctx} ,(
    $.h(Show ,{
      when: () => (exception() == empty)
      
      ,fallback: () => fallback(untrack(exception) ,reset)
  
      ,keyed: undefined
    } ,children)
  ))
}
