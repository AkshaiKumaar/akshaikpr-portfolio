(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const header = document.querySelector('header')
  const progress = document.querySelector('.progress')
  const portrait = document.querySelector('.portrait')
  const sections = Array.from(document.querySelectorAll('#links a'), link =>
    ({link, section:document.querySelector(link.hash)}))
  // Keep both side menus in the same order as the header.
  for (const side of ['left','right']) {
    const rail = document.createElement('nav')
    rail.className = 'section-rail ' + side
    rail.setAttribute('aria-label', 'Page sections (' + side + ')')
    for (const item of sections) {
      const marker = document.createElement('a')
      marker.href = item.link.hash
      const label = document.createElement('span')
      label.textContent = item.link.textContent
      marker.append(label)
      rail.append(marker)
      item[side] = marker
    }
    header.after(rail)
  }
  let active
  let frame = 0
  function draw() {
    frame = 0
    const max = Math.max(document.documentElement.scrollHeight - innerHeight,1)
    const y = Math.max(0,Math.min(scrollY,max))
    let current = sections.filter(({section})=>section.getBoundingClientRect().top <= innerHeight*.36).pop()
    if (y >= max-2) current = sections[sections.length-1]
    if (current !== active) {
      for (const item of [active,current]) {
        if (!item) continue
        for (const link of [item.link,item.left,item.right]) {
          if (item === current) link.setAttribute('aria-current','location')
          else link.removeAttribute('aria-current')
        }
      }
      active = current
    }
    header.classList.toggle('scrolled', y>16)
    progress.style.transform = 'scaleX('+y/max+')'
    if (!reduce.matches && y < innerHeight*2) {
      portrait.style.setProperty('--turn',y*.14+'deg')
      portrait.style.setProperty('--lift',-Math.min(24,y*.045)+'px')
    }
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(draw) }
  addEventListener('scroll',schedule,{passive:true})
  addEventListener('resize',schedule)
  new ResizeObserver(schedule).observe(document.body)
  draw()

  // Reveal only once. Content stays accessible if JavaScript is unavailable.
  const reveal = new IntersectionObserver(entries=>{
    for (const {target,isIntersecting} of entries) {
      if (!isIntersecting) continue
      reveal.unobserve(target)
      if (!reduce.matches) target.classList.add('arrive')
    }
  },{rootMargin:'0px 0px -4% 0px'})
  document.querySelectorAll('.stats>div,section>.label,section>h2,.showcase,.tech-card,.row,.contact-grid>div,#enquiry').forEach(el=>{
    const delay = el.matches('.stats>div') ? [...el.parentElement.children].indexOf(el)*65 : el.matches('.tech-card') ? [...el.parentElement.children].indexOf(el)*85 : el.matches('h2,#enquiry') ? 70 : 0
    el.style.setProperty('--delay',delay+'ms')
    reveal.observe(el)
  })

  // Ease coarse wheel steps. Leave touch, zoom, text areas and fine trackpad input alone.
  let target = 0, start = 0, time = 0, wheelFrame = 0
  function cancel() {
    cancelAnimationFrame(wheelFrame)
    wheelFrame = 0
  }
  function step(now) {
    const t = Math.min(1,Math.max(0,(now-time)/260))
    scrollTo({top:start+(target-start)*(1-(1-t)**3),behavior:'instant'})
    wheelFrame = t<1 ? requestAnimationFrame(step) : 0
  }
  addEventListener('wheel',event=>{
    const delta = event.deltaY
    if (reduce.matches || !event.cancelable || event.defaultPrevented ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
        event.deltaX || !delta || (!event.deltaMode && Math.abs(delta)<60) ||
        event.target.closest('textarea,select,[contenteditable],[data-native-scroll]')) {
      cancel()
      return
    }
    const distance = delta*(event.deltaMode===1?18:event.deltaMode===2?innerHeight:1)
    const base = wheelFrame && Math.sign(target-scrollY)===Math.sign(delta) ? target : scrollY
    cancel()
    start = scrollY
    target = Math.max(0,Math.min(base+distance,document.documentElement.scrollHeight-innerHeight))
    if (target===start) return
    event.preventDefault()
    time = performance.now()
    wheelFrame = requestAnimationFrame(step)
  },{passive:false})
  for (const type of ['pointerdown','touchstart','keydown','hashchange','resize']) {
    addEventListener(type,cancel,{passive:true,capture:true})
  }
  reduce.addEventListener('change',cancel)
})()
