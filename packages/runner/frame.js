addEventListener('message', ({source, ports, data}) => {
  if (source !== parent || ports.length !== 1) return
  const port = ports[0]
  const url = URL.createObjectURL(new Blob([data.source], {type:'text/javascript'}))
  const worker = new Worker(url)
  const finish = result => {
    worker.terminate()
    URL.revokeObjectURL(url)
    if (typeof result?.out === 'string' && typeof result?.error === 'string')
      port.postMessage({out: result.out.slice(0,8192), error: result.error.slice(0,8192)})
  }
  worker.onmessage = event => finish(event.data)
  worker.onerror = event => finish({out:'',error:event.message || 'Worker unavailable'})
  worker.postMessage(data.request)
}, {once:true})
