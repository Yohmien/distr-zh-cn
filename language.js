;(() => {
  const languages = [
    {
      code: 'zh-CN',
      name: '简体中文',
      aliases: '中文 汉语 chinese simplified zh hans zhongwen jianti',
      label: '界面语言',
      search: '搜索语言',
      empty: '未找到匹配的语言',
      warning: '切换语言将刷新页面，未保存的内容会丢失。继续吗？',
    },
    {
      code: 'en',
      name: 'English',
      aliases: '英文 英语 en-us en-gb',
      label: 'Language',
      search: 'Search languages',
      empty: 'No matching languages',
      warning: 'Changing language reloads this page and discards unsaved changes. Continue?',
    },
  ]
  const current = languages.find((item) => item.code === document.documentElement.lang)
  if (!current) return
  const hosts = 'app-general-settings, app-user-general-settings, app-login app-auth-page form'
  let serial = 0
  const style = document.createElement('style')
  style.textContent = `
    [data-distr-language]{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 20px}
    [data-distr-language] label{margin:0}
    [data-distr-language] .lang-box{position:relative;width:13rem;max-width:100%}
    [data-distr-language] input{width:100%;padding-right:32px;cursor:pointer}
    [data-distr-language] input[aria-expanded=true]{cursor:text}
    [data-distr-language] svg{position:absolute;right:12px;top:50%;transform:translateY(-50%);pointer-events:none}
    [data-distr-language] [role=listbox]{position:absolute;top:calc(100% + 4px);left:0;right:0;z-index:50;
      max-height:13rem;overflow:auto;border:1px solid #cbd5e1;border-radius:8px;padding:4px;
      box-shadow:0 6px 18px #0f172a20;background:white;color:#1e293b;font-size:14px}
    .dark [data-distr-language] [role=listbox]{background:#1e293b;color:#f1f5f9;border-color:#475569}
    [data-distr-language] [role=listbox]>div{padding:8px;border-radius:5px}
    [data-distr-language] [role=option]{cursor:pointer}
    [data-distr-language] [aria-selected=true]::after{content:'✓';float:right}
    [data-distr-language] [role=option]:hover,[data-distr-language] .highlight{background:#64748b26}
  `
  document.head.append(style)

  function mount(host) {
    if (host.querySelector('[data-distr-language]')) return
    const id = 'distr-language-' + ++serial
    const group = document.createElement('div')
    group.dataset.distrLanguage = ''
    group.innerHTML = `<label class="distr-label" for="${id}"></label>
      <div class="lang-box">
        <input class="distr-input" id="${id}" role="combobox" autocomplete="off" spellcheck="false"
          aria-expanded="false" aria-autocomplete="list" aria-controls="${id}-list">
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="m4 6 4 4 4-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
        </svg>
        <div id="${id}-list" role="listbox" hidden></div>
      </div>`
    const input = group.querySelector('input')
    const list = group.querySelector('[role=listbox]')
    group.querySelector('label').textContent = current.label
    input.placeholder = current.search
    list.setAttribute('aria-label', current.label)
    let choices = [],
      active = 0
    function close() {
      input.value = current.name
      input.setAttribute('aria-expanded', 'false')
      input.removeAttribute('aria-activedescendant')
      list.hidden = true
    }
    function choose(item) {
      close()
      if (!item || item === current) return
      if (document.querySelector('form.ng-dirty') && !confirm(current.warning)) return
      document.cookie = 'distr_ui_lang=' + item.code + '; Path=/; Max-Age=31536000; SameSite=Lax'
      location.reload()
    }
    function render() {
      input.setAttribute('aria-expanded', 'true')
      input.removeAttribute('aria-activedescendant')
      list.hidden = false
      list.replaceChildren()
      if (!choices.length) {
        const status = document.createElement('div')
        status.setAttribute('role', 'status')
        status.textContent = current.empty
        list.append(status)
      }
      choices.forEach((item, index) => {
        const option = document.createElement('div')
        option.textContent = item.name
        option.id = id + '-' + item.code
        option.setAttribute('role', 'option')
        option.setAttribute('aria-selected', String(item === current))
        option.onmousedown = (event) => event.preventDefault()
        option.onclick = () => choose(item)
        list.append(option)
        if (index === active) {
          option.className = 'highlight'
          input.setAttribute('aria-activedescendant', option.id)
          option.scrollIntoView({ block: 'nearest' })
        }
      })
    }
    function open() {
      if (!list.hidden) return
      input.value = ''
      choices = languages
      active = languages.indexOf(current)
      render()
    }
    input.onfocus = open
    input.onclick = open
    input.onblur = close
    input.oninput = () => {
      const query = input.value.trim().toLowerCase()
      choices = languages.filter((item) =>
        item.name.toLowerCase().includes(query) ||
        [item.code, ...item.aliases.split(' ')].some((word) => word.toLowerCase().startsWith(query)),
      )
      active = 0
      render()
    }
    input.onkeydown = (event) => {
      if (event.isComposing || !['Escape', 'ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) return
      event.preventDefault()
      event.stopPropagation()
      if (event.key === 'Escape') return close()
      if (list.hidden) return open()
      if (event.key === 'Enter') return choose(choices[active])
      if (choices.length)
        active = (active + choices.length + (event.key === 'ArrowDown' ? 1 : -1)) % choices.length
      render()
    }
    close()
    host.prepend(group)
  }
  function scan(root) {
    if (root.matches(hosts)) mount(root)
    root.querySelectorAll(hosts).forEach(mount)
  }
  new MutationObserver((records) => {
    for (const record of records) for (const node of record.addedNodes) if (node.nodeType === 1) scan(node)
  }).observe(document.body, { childList: true, subtree: true })
  scan(document.body)
})()
