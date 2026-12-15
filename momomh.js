class MomoComic extends ComicSource {
    name = "摸摸漫画"
    key = "momomh"
    version = "1.0.0"
    minAppVersion = "1.16.0"
    url = "https://137syh.github.io/venera-syh/momomh.js"

    static ua = "Mozilla/5.0 (Linux; Android 10; K; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/124.0.6367.82 Mobile Safari/537.36"

    static defaultBases = [
        "https://j3uursz.xyz",
        "https://odvjr4o.com",
        "https://mmjuice.xyz",
        "https://raxctyoe.xyz",
        "https://mmero.com"
    ]

    static maxLines = 5

    static channelNames = {
        1: "韩漫",
        2: "同人志",
        3: "写真",
        4: "杂志",
        5: "单行本"
    }

    _baseUrl = null
    _baseTime = 0
    _basePromise = null
    _resolvePromise = null
    _refreshPromise = null
    _lastSelectedIndex = null
    apiDomains = []
    _imageHost = "https://c2.2thewash.com"
    _coverHost = "https://cover.2thewash.com"

    // ---------- 基础工具 ----------
    _setting(key, fallback) {
        try {
            const value = this.loadSetting(key)
            if (value === undefined || value === null || value === "") return fallback
            return value
        } catch (e) {
            return fallback
        }
    }

    _normalizeHost(value) {
        let host = String(value || "").trim().replace(/\/+$/, "")
        if (!host) return ""
        if (!/^https?:\/\//i.test(host)) host = "https://" + host
        return host
    }

    _origin(url) {
        return this._normalizeHost(url)
    }

    _host(url) {
        return this._origin(url).replace(/^https?:\/\//i, "").split("/")[0]
    }

    _jsonHeaders(extra) {
        const base = this._baseUrl || "https://j3uursz.xyz"
        return {
            "Accept": "application/json, text/plain, */*",
            "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
            "Content-Type": "application/json",
            "Origin": base,
            "Referer": base + "/",
            "User-Agent": MomoComic.ua,
            ...(extra || {})
        }
    }

    _getAuth() {
        let auth = this.loadData("auth")
        if (typeof auth === "string") {
            try { auth = JSON.parse(auth) } catch (e) { auth = null }
        }
        return auth && auth.token ? auth : null
    }

    _restoreAuthCookies() {
        const auth = this._getAuth()
        if (!auth || !this._baseUrl) return
        const host = this._host(this._baseUrl)
        const cookies = [new Cookie({ name: "_token", value: auth.token, domain: host })]
        if (auth.refreshToken) {
            cookies.push(new Cookie({ name: "_refreshToken", value: auth.refreshToken, domain: host }))
        }
        try {
            Network.setCookies(this._baseUrl + "/", cookies)
        } catch (e) {
            console.log("写入登录 Cookie 失败:", e)
        }
    }

    // ---------- 线路列表 ----------
    _loadApiDomains() {
        const list = []
        const add = (value) => {
            const url = this._origin(value)
            if (url && !list.includes(url) && list.length < MomoComic.maxLines) list.push(url)
        }
        for (const url of MomoComic.defaultBases) add(url)
        const saved = this.loadData("apiDomains")
        if (Array.isArray(saved)) {
            for (const url of saved) add(url)
        }
        this.apiDomains = list
    }

    _saveApiDomains() {
        this.saveData("apiDomains", this.apiDomains)
    }

    _rememberDomain(base) {
        const url = this._origin(base)
        if (!url) return
        if (!Array.isArray(this.apiDomains)) this.apiDomains = []
        if (!this.apiDomains.includes(url) && this.apiDomains.length < MomoComic.maxLines) {
            this.apiDomains.push(url)
            this._saveApiDomains()
        }
    }

    _selectedIndex() {
        if (!Array.isArray(this.apiDomains) || this.apiDomains.length === 0) this._loadApiDomains()
        let index = parseInt(this._setting("apiDomain", "1"), 10)
        if (!isFinite(index) || index < 1 || index > this.apiDomains.length) index = 1
        return index
    }

    _syncSelectedDomain() {
        const index = this._selectedIndex()
        if (index === this._lastSelectedIndex) return
        this._lastSelectedIndex = index
        const base = this.apiDomains[index - 1]
        if (base) this._setBase(base)
    }

    // ---------- 线路发现 ----------
    _candidateBases() {
        const list = []
        const add = (value) => {
            const url = this._origin(value)
            if (url && !list.includes(url)) list.push(url)
        }
        const saved = this.loadData("base")
        if (saved && saved.url) add(saved.url)
        if (Array.isArray(this.apiDomains)) {
            for (const url of this.apiDomains) add(url)
        }
        for (const url of MomoComic.defaultBases) add(url)
        return list
    }

    async _dynamicBases() {
        const list = []
        try {
            const res = await Network.get("https://api.2thewash.com/Domain", {
                "Accept": "application/json",
                "User-Agent": MomoComic.ua
            })
            if (res.status !== 200) return list
            const json = JSON.parse(res.body || "{}")
            const rows = (json.data || []).filter(x => Number(x.type) === 1 && x.domain)
            rows.sort((a, b) => (Number(a.sorting) || 0) - (Number(b.sorting) || 0) || (Number(a.id) || 0) - (Number(b.id) || 0))
            for (const row of rows) {
                const url = this._origin(String(row.domain).replace(/\s+/g, ""))
                if (url && !list.includes(url)) list.push(url)
            }
        } catch (e) {
            console.log("读取域名发布接口失败:", e)
        }
        if (list.length === 0) {
            try {
                const cfgRes = await Network.get("https://mmbrrud.xyz/app.config", {
                    "Accept": "text/plain,*/*",
                    "User-Agent": MomoComic.ua
                })
                if (cfgRes.status === 200) {
                    const lines = String(cfgRes.body || "").split(/\r?\n/)
                    for (const line of lines) {
                        const match = line.match(/^web\d+\s*=\s*(https?:\/\/\S+)/i)
                        if (match) {
                            const url = this._origin(match[1])
                            if (url && !list.includes(url)) list.push(url)
                        }
                    }
                }
            } catch (e) {
                console.log("读取发布页配置失败:", e)
            }
        }
        return list
    }

    _setBase(base) {
        this._baseUrl = this._origin(base)
        this._baseTime = Date.now()
        this._rememberDomain(this._baseUrl)
        this.saveData("base", { url: this._baseUrl, ts: this._baseTime })
        this._restoreAuthCookies()
    }

    async _doResolveBase() {
        const candidates = this._candidateBases()
        for (const base of candidates) {
            if ((await this.testApiNode(base)).success) {
                this._setBase(base)
                return this._baseUrl
            }
        }
        const dynamic = await this._dynamicBases()
        for (const base of dynamic) {
            if (candidates.includes(base)) continue
            if ((await this.testApiNode(base)).success) {
                this._setBase(base)
                return this._baseUrl
            }
        }
        throw new Error("无法连接摸摸漫画任何可用线路，请检查网络后重试")
    }

    async _resolveBase(force) {
        if (this._resolvePromise) return await this._resolvePromise
        this._resolvePromise = this._doResolveBase()
        try {
            return await this._resolvePromise
        } finally {
            this._resolvePromise = null
        }
    }

    async _ensureBase() {
        this._syncSelectedDomain()
        if (this._baseUrl && Date.now() - this._baseTime < 21600000) return this._baseUrl
        if (this._basePromise) return await this._basePromise
        this._basePromise = this._resolveBase(false)
        try {
            return await this._basePromise
        } finally {
            this._basePromise = null
        }
    }

    // ---------- 线路检测 ----------
    async testApiNode(base) {
        const startTime = Date.now()
        try {
            const res = await Promise.race([
                Network.get(base + "/api/comic/items?pageNo=1&pageSize=1", {
                    "Accept": "application/json",
                    "User-Agent": MomoComic.ua
                }),
                new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 4000))
            ])
            if (res.status !== 200) return { success: false, latency: 0 }
            const json = JSON.parse(res.body || "")
            if (!json || !Array.isArray(json.items)) return { success: false, latency: 0 }
            return { success: true, latency: Date.now() - startTime }
        } catch (e) {
            return { success: false, latency: 0 }
        }
    }

    async optimizeNodes() {
        if (!Array.isArray(this.apiDomains) || this.apiDomains.length === 0) this._loadApiDomains()
        const domains = this.apiDomains.slice()
        UI.showMessage("正在检测线路延迟...")
        const nodeResults = await Promise.all(domains.map(base => this.testApiNode(base)))
        const results = domains.map((base, i) => ({
            index: i + 1,
            base: base,
            host: this._host(base),
            latency: nodeResults[i].latency,
            success: nodeResults[i].success
        }))
        results.sort((a, b) => {
            if (!a.success && !b.success) return 0
            if (!a.success) return 1
            if (!b.success) return -1
            return a.latency - b.latency
        })

        let message = "线路延迟检测结果:\n\n"
        for (let i = 0; i < results.length; i++) {
            const r = results[i]
            const status = r.success ? `${r.latency}ms` : "连接失败"
            const mark = i === 0 && r.success ? " 👈 最快" : ""
            const current = this._baseUrl === r.base ? "（当前）" : ""
            message += `线路${r.index}: ${r.host}${current}\n延迟: ${status}${mark}\n\n`
        }
        if (results.length === 0 || !results[0].success) {
            message += "所有线路均连接失败，请检查网络后重试"
        }

        UI.showDialog(
            "节点延迟",
            message,
            [
                { text: "关闭", callback: () => { } },
                { text: "重新测试", callback: () => setTimeout(() => this.optimizeNodes(), 100) }
            ]
        )
    }

    async refreshDomains(showConfirmDialog) {
        UI.showMessage("正在刷新线路列表...")
        const domains = []
        const add = (value) => {
            const url = this._origin(value)
            if (url && !domains.includes(url) && domains.length < MomoComic.maxLines) domains.push(url)
        }
        for (const url of MomoComic.defaultBases) add(url)
        if (Array.isArray(this.apiDomains)) {
            for (const url of this.apiDomains) add(url)
        }

        const dynamic = await this._dynamicBases()
        const newDomains = dynamic.filter(url => !domains.includes(url))
        const checks = await Promise.all(newDomains.map(url => this.testApiNode(url)))
        for (let i = 0; i < newDomains.length; i++) {
            if (checks[i].success) add(newDomains[i])
        }

        let message = "当前线路列表:\n\n"
        for (let i = 0; i < domains.length; i++) {
            message += `线路${i + 1}: ${this._host(domains[i])}\n\n`
        }

        const applyDomains = async () => {
            this.apiDomains = domains.slice(0, MomoComic.maxLines)
            this._saveApiDomains()
            this._lastSelectedIndex = this._selectedIndex()
            this._baseUrl = null
            this._baseTime = 0
            const selected = this.apiDomains[this._lastSelectedIndex - 1]
            const check = selected ? await this.testApiNode(selected) : { success: false }
            if (check.success) {
                this._setBase(selected)
                return
            }
            try {
                await this._resolveBase(true)
            } catch (e) {
                UI.showMessage("线路刷新失败: " + (e.message || e))
            }
        }

        if (showConfirmDialog) {
            UI.showDialog(
                "刷新线路列表",
                message,
                [
                    { text: "取消", callback: () => { } },
                    { text: "应用", callback: applyDomains }
                ]
            )
        } else {
            await applyDomains()
        }
    }

    // ---------- 初始化 ----------
    async init() {
        try {
            this._loadApiDomains()
            const cached = this.loadData("base")
            if (cached && cached.url && Date.now() - Number(cached.ts || 0) < 21600000) {
                this._baseUrl = this._origin(cached.url)
                this._baseTime = Number(cached.ts || 0)
                this._restoreAuthCookies()
            }
            this._syncSelectedDomain()
        } catch (e) {
            console.log("初始化失败:", e)
        }
    }

    // ---------- HTTP ----------
    async _apiRaw(path, method, body, extraHeaders, retryBase) {
        const base = await this._ensureBase()
        const headers = this._jsonHeaders(extraHeaders)
        let data = null
        if (body !== undefined && body !== null) {
            data = typeof body === "string" ? body : JSON.stringify(body)
        }
        let res
        try {
            res = await Network.sendRequest(method || "GET", base + path, headers, data)
        } catch (e) {
            if (retryBase !== false) {
                await this._resolveBase(true)
                return await this._apiRaw(path, method, body, extraHeaders, false)
            }
            throw e
        }
        const text = res.body || ""
        const looksHtml = /^\s*</.test(text) || text.indexOf("Page not found") >= 0
        if (retryBase !== false && (res.status === 0 || looksHtml)) {
            await this._resolveBase(true)
            return await this._apiRaw(path, method, body, extraHeaders, false)
        }
        return res
    }

    _httpError(res) {
        let message = "HTTP " + res.status
        try {
            const json = JSON.parse(res.body || "")
            if (json.desc) message += ": " + json.desc
            else if (json.message) message += ": " + json.message
            else if (json.statusMessage) message += ": " + json.statusMessage
        } catch (e) {}
        return new Error(message)
    }

    async _apiJson(path, method, body, extraHeaders) {
        const res = await this._apiRaw(path, method, body, extraHeaders, true)
        if (res.status < 200 || res.status >= 300) throw this._httpError(res)
        try {
            return JSON.parse(res.body || "")
        } catch (e) {
            throw new Error("接口返回格式异常: " + String(res.body || "").slice(0, 120))
        }
    }

    async _doRefreshAuth() {
        const base = await this._ensureBase()
        const res = await Network.sendRequest("POST", base + "/api/member/refresh", this._jsonHeaders(), "")
        let json = null
        try { json = JSON.parse(res.body || "") } catch (e) {}
        if (res.status === 200 && json && json.code === 1000 && json.data && json.data.token) {
            const old = this._getAuth() || {}
            const auth = {
                token: json.data.token,
                refreshToken: json.data.refreshToken || old.refreshToken || "",
                email: old.email || ""
            }
            this.saveData("auth", auth)
            this._restoreAuthCookies()
            return true
        }
        throw new Error("Login expired")
    }

    async _refreshAuth() {
        if (this._refreshPromise) return await this._refreshPromise
        this._refreshPromise = this._doRefreshAuth()
        try {
            return await this._refreshPromise
        } finally {
            this._refreshPromise = null
        }
    }

    async _authApiRaw(path, method, body) {
        const auth = this._getAuth()
        if (!auth) throw new Error("Login expired")
        let res = await this._apiRaw(path, method, body, null, true)
        if (res.status === 401 || res.status >= 500) {
            await this._refreshAuth()
            res = await this._apiRaw(path, method, body, null, true)
            if (res.status === 401 || res.status >= 500) throw new Error("Login expired")
        }
        if (res.status < 200 || res.status >= 300) throw this._httpError(res)
        return res
    }

    async _authApiJson(path, method, body) {
        const res = await this._authApiRaw(path, method, body)
        try {
            return JSON.parse(res.body || "")
        } catch (e) {
            throw new Error("收藏数据解析失败")
        }
    }

    // ---------- 数据解析 ----------
    _channelName(channel) {
        return MomoComic.channelNames[Number(channel)] || ""
    }

    _coverUrl(id) {
        const host = this._coverHost || "https://cover.2thewash.com"
        return host + "/comic/" + encodeURIComponent(String(id)) + "/cover.jpg"
    }

    _parseComic(item, fallbackChannel) {
        const id = String(item.id)
        const channel = Number(item.channel || fallbackChannel || 0)
        const channelName = this._channelName(channel)
        const tags = []
        if (channelName) tags.push(channelName)
        if (item.chinese) tags.push("汉化")
        if (channel === 1) tags.push(item.type ? "已完结" : "连载中")

        const parts = []
        if (channel === 1) {
            if (item.chapter) parts.push("共 " + item.chapter + " 话")
            parts.push(item.type ? "已完结" : "连载中")
        } else if (channelName) {
            parts.push(channelName)
            if (item.chapter && Number(item.chapter) > 1) parts.push("共 " + item.chapter + " 话")
        } else if (item.chapter) {
            parts.push("共 " + item.chapter + " 话")
        }
        if (item.chinese) parts.push("汉化")

        return new Comic({
            id: id,
            title: item.title || ("漫画 " + id),
            subtitle: parts.join(" · "),
            cover: this._coverUrl(id),
            tags: tags,
            description: item.desc || item.description || ""
        })
    }

    _maxPage(data, page, pageSize) {
        const total = Number(data && data.total || 0)
        const size = Number(data && data.size || pageSize || 30)
        let maxPage = size > 0 ? Math.ceil(total / size) : Number(page || 1)
        if (!isFinite(maxPage) || maxPage < 1) maxPage = 1
        return maxPage
    }

    _formatDate(date) {
        return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0")
    }

    async _dailyData(page, pageSize) {
        page = Number(page) || 1
        pageSize = Number(pageSize) || 30
        const now = new Date()
        const tries = page === 1 ? 3 : 1
        for (let i = 0; i < tries; i++) {
            const date = this._formatDate(new Date(now.getTime() - i * 86400000))
            const data = await this._apiJson("/api/comic/daily?date=" + encodeURIComponent(date) + "&pageNo=" + page + "&pageSize=" + pageSize)
            if (data && data.items && data.items.length) return data
            if (page > 1) return data || { items: [] }
        }
        return { items: [], page: page, size: pageSize, total: 0 }
    }

    // ---------- 账号 ----------
    account = {
        login: async (account, pwd) => {
            const base = await this._ensureBase()
            const res = await Network.sendRequest(
                "POST",
                base + "/api/member/signin",
                this._jsonHeaders(),
                JSON.stringify({ email: account, password: pwd })
            )
            let json = null
            try { json = JSON.parse(res.body || "") } catch (e) {}
            if (res.status !== 200 || !json || json.code !== 1000 || !json.data || !json.data.token) {
                const reason = json && (json.desc || json.message) ? (json.desc || json.message) : ("HTTP " + res.status)
                throw new Error("登录失败: " + reason)
            }
            this.saveData("auth", {
                token: json.data.token,
                refreshToken: json.data.refreshToken || "",
                email: account
            })
            this._restoreAuthCookies()
            return "ok"
        },

        logout: () => {
            for (const url of MomoComic.defaultBases) {
                try { Network.deleteCookies(url + "/") } catch (e) {}
            }
            if (this._baseUrl) {
                try { Network.deleteCookies(this._baseUrl + "/") } catch (e) {}
            }
            this.saveData("auth", null)
            return "ok"
        },

        registerWebsite: null
    }

    // ---------- 探索 ----------
    explore = [
        {
            title: "摸摸漫画",
            type: "multiPartPage",
            load: async () => {
                const parts = []

                try {
                    const daily = await this._dailyData(1, 20)
                    if (daily.items && daily.items.length) {
                        parts.push({
                            title: "每日更新",
                            comics: daily.items.map(x => this._parseComic(x)),
                            viewMore: { page: "category", attributes: { category: "每日更新", param: "daily" } }
                        })
                    }
                } catch (e) {
                    console.log("加载每日更新失败:", e)
                }

                let sections = []
                try {
                    sections = await this._apiJson("/api/comic/sections")
                } catch (e) {
                    console.log("加载分区列表失败:", e)
                }

                if (Array.isArray(sections)) {
                    for (const section of sections) {
                        if (!section || Number(section.id) >= 99990 || Number(section.id) === 1) continue
                        try {
                            const count = Number(section.countPc) || 12
                            const data = await this._apiJson("/api/comic/section?id=" + encodeURIComponent(section.id) + "&pageNo=1&pageSize=" + count)
                            if (data.items && data.items.length) {
                                parts.push({
                                    title: section.title,
                                    comics: data.items.map(x => this._parseComic(x)),
                                    viewMore: { page: "category", attributes: { category: section.title, param: "section:" + section.id } }
                                })
                            }
                        } catch (e) {
                            console.log("加载分区失败 " + section.title + ":", e)
                        }
                    }
                }

                if (!parts.length) throw new Error("没有加载到漫画内容，请检查网络或切换线路")
                return parts
            }
        }
    ]

    // ---------- 分类 ----------
    category = {
        title: "摸摸漫画",
        parts: [
            {
                name: "频道",
                type: "fixed",
                categories: ["韩漫", "同人志", "写真", "杂志", "单行本", "最新更新"],
                categoryParams: ["channel:1", "channel:2", "channel:3", "channel:4", "channel:5", "latest"],
                itemType: "category"
            },
            {
                name: "精选",
                type: "fixed",
                categories: ["每日更新", "摸摸精选", "全彩精选", "无码精选", "最新韩漫"],
                categoryParams: ["daily", "section:7", "section:4", "section:9", "section:8"],
                itemType: "category"
            },
            {
                name: "状态",
                type: "fixed",
                categories: ["连载中", "已完结"],
                categoryParams: ["status:false", "status:true"],
                itemType: "category"
            },
            {
                name: "排行",
                type: "fixed",
                categories: ["日漫周榜", "韩漫周榜"],
                categoryParams: ["rank:weekly:2", "rank:weekly:1"],
                itemType: "category"
            },
            {
                name: "热门标签",
                type: "fixed",
                categories: ["纯爱", "NTR", "校园", "后宫", "百合", "全彩", "无修正", "中文", "巨乳", "御姐", "人妻", "女仆"],
                categoryParams: ["tag:338", "tag:143", "tag:24", "tag:12", "tag:77", "tag:33", "tag:71", "tag:312", "tag:25", "tag:617", "tag:510", "tag:602"],
                itemType: "category"
            }
        ],
        enableRankingPage: true
    }

    categoryComics = {
        load: async (category, param, options, page) => {
            page = Number(page) || 1
            const pageSize = 30
            const value = String(param || "latest")

            if (value === "daily") {
                const data = await this._dailyData(page, pageSize)
                return {
                    comics: (data.items || []).map(x => this._parseComic(x)),
                    maxPage: this._maxPage(data, page, pageSize)
                }
            }

            if (value.indexOf("rank:") === 0) {
                const seg = value.split(":")
                const period = seg[1] || "weekly"
                const channel = seg[2] || "2"
                const data = await this._apiJson("/api/comic/rank?period=" + encodeURIComponent(period) + "&channel=" + encodeURIComponent(channel))
                return {
                    comics: (data.items || []).map(x => this._parseComic(x)),
                    maxPage: 1
                }
            }

            if (value.indexOf("section:") === 0) {
                const id = value.slice(8)
                if (id === "1") {
                    const data = await this._dailyData(page, pageSize)
                    return {
                        comics: (data.items || []).map(x => this._parseComic(x)),
                        maxPage: this._maxPage(data, page, pageSize)
                    }
                }
                const data = await this._apiJson("/api/comic/section?id=" + encodeURIComponent(id) + "&pageNo=" + page + "&pageSize=" + pageSize)
                return {
                    comics: (data.items || []).map(x => this._parseComic(x)),
                    maxPage: this._maxPage(data, page, pageSize)
                }
            }

            let path = "/api/comic/items?pageNo=" + page + "&pageSize=" + pageSize
            if (value.indexOf("channel:") === 0) {
                path += "&channel=" + encodeURIComponent(value.slice(8))
            } else if (value.indexOf("tag:") === 0) {
                path += "&tagIds=" + encodeURIComponent(value.slice(4))
            } else if (value.indexOf("status:") === 0) {
                path += "&isEnded=" + encodeURIComponent(value.slice(7))
            }
            const data = await this._apiJson(path)
            return {
                comics: (data.items || []).map(x => this._parseComic(x)),
                maxPage: this._maxPage(data, page, pageSize)
            }
        },

        ranking: {
            options: ["weekly:2-日漫周榜", "weekly:1-韩漫周榜"],
            load: async (option, page) => {
                const seg = String(option || "weekly:2").split(":")
                const period = seg[0] || "weekly"
                const channel = seg[1] || "2"
                const data = await this._apiJson("/api/comic/rank?period=" + encodeURIComponent(period) + "&channel=" + encodeURIComponent(channel))
                return {
                    comics: (data.items || []).map(x => this._parseComic(x)),
                    maxPage: 1
                }
            }
        }
    }

    // ---------- 搜索 ----------
    search = {
        load: async (keyword, options, page) => {
            keyword = String(keyword || "").trim()
            page = Number(page) || 1
            if (!keyword) return { comics: [], maxPage: 1 }
            const data = await this._apiJson("/api/comic/search?keyword=" + encodeURIComponent(keyword) + "&pageNo=" + page + "&pageSize=30&type=1")
            return {
                comics: (data.items || []).map(x => this._parseComic(x)),
                maxPage: this._maxPage(data, page, 30)
            }
        },
        enableTagsSuggestions: false
    }

    // ---------- 网络收藏 ----------
    favorites = {
        multiFolder: false,

        addOrDelFavorite: async (comicId, folderId, isAdding) => {
            const id = Number(String(comicId || "").replace(/[^\d]/g, ""))
            if (!id) throw new Error("无效漫画ID")
            await this._authApiRaw("/api/favorite", isAdding ? "POST" : "DELETE", { id: id })
            return "ok"
        },

        loadComics: async (page, folder) => {
            page = Number(page) || 1
            const data = await this._authApiJson("/api/favorite?pageNo=" + page + "&pageSize=30&type=1", "GET", null)
            const items = data.items || []
            return {
                comics: items.map(x => this._parseComic(x)),
                maxPage: items.length >= 30 ? page + 1 : page
            }
        }
    }

    // ---------- 漫画详情与章节 ----------
    comic = {
        loadInfo: async (id) => {
            let comicId = String(id || "").trim()
            const linkMatch = comicId.match(/\/comics\/(\d+)/)
            if (linkMatch) comicId = linkMatch[1]
            comicId = comicId.replace(/[^\d]/g, "")
            if (!comicId) throw new Error("无效漫画ID")

            const data = await this._apiJson("/api/comic/content", "POST", { id: Number(comicId) })
            if (!data || !data.id) throw new Error("漫画不存在或已下架")

            const chapters = {}
            const list = data.chapters || []
            for (const chapter of list) {
                const number = chapter.number
                let title = String(chapter.title || "").trim()
                if (!title) title = "第" + number + "话"
                chapters[String(number)] = title
            }
            if (Object.keys(chapters).length === 0) chapters["1"] = "第1话"

            const tagList = data.tags || []
            const tagNames = tagList.map(x => x.name).filter(Boolean)
            const tags = {}
            if (data.author) tags["作者"] = [String(data.author)]
            if (tagNames.length) tags["标签"] = tagNames
            const channelName = this._channelName(data.channel)
            if (channelName) tags["频道"] = [channelName]
            tags["状态"] = [data.isEnded ? "已完结" : "连载中"]
            if (data.readCount !== undefined && data.readCount !== null) tags["浏览"] = [String(data.readCount)]
            if (data.favCount !== undefined && data.favCount !== null) tags["收藏"] = [String(data.favCount)]

            let recommend = []
            if (tagList.length && tagList[0] && tagList[0].id) {
                try {
                    const rec = await this._apiJson("/api/comic/items?tagIds=" + encodeURIComponent(tagList[0].id) + "&pageNo=1&pageSize=11")
                    recommend = (rec.items || [])
                        .filter(x => String(x.id) !== String(comicId))
                        .slice(0, 10)
                        .map(x => this._parseComic(x))
                } catch (e) {
                    console.log("加载推荐失败:", e)
                }
            }

            return new ComicDetails({
                id: String(comicId),
                title: data.title || ("漫画 " + comicId),
                subtitle: data.author || "",
                cover: this._coverUrl(comicId),
                description: data.desc || "",
                tags: tags,
                chapters: chapters,
                isFavorite: data.isFav === true,
                recommend: recommend,
                likesCount: Number(data.favCount || 0),
                updateTime: ""
            })
        },

        loadEp: async (comicId, epId) => {
            const id = String(comicId || "").replace(/[^\d]/g, "")
            if (!id) throw new Error("无效漫画ID")
            let chapter = parseInt(String(epId || "1").replace(/[^\d]/g, ""), 10)
            if (!isFinite(chapter) || chapter <= 0) chapter = 1

            const info = await this._apiJson("/api/comic/chapter", "POST", { id: Number(id), chapter: chapter })
            const pages = Number(info.pages || 0)
            if (!pages) throw new Error("本章节没有图片")

            const host = (this._imageHost || "https://c2.2thewash.com").replace(/\/+$/, "")
            const images = []
            for (let i = 1; i <= pages; i++) {
                images.push(host + "/comic/" + id + "/" + chapter + "/" + i + ".jpg")
            }
            return { images: images }
        },

        onImageLoad: (url, comicId, epId) => {
            const base = this._baseUrl || "https://j3uursz.xyz"
            return {
                headers: {
                    "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
                    "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
                    "Referer": base + "/",
                    "User-Agent": MomoComic.ua
                },
                onResponse: (data) => {
                    try {
                        let text = Convert.decodeUtf8(data).trim()
                        const comma = text.indexOf(",")
                        if (text.indexOf("data:") === 0 && comma >= 0) text = text.slice(comma + 1)
                        text = text.replace(/\s+/g, "")
                        if (!text || !/^[A-Za-z0-9+/]+={0,2}$/.test(text)) return data
                        return Convert.decodeBase64(text)
                    } catch (e) {
                        return data
                    }
                }
            }
        },

        onThumbnailLoad: (url) => {
            const base = this._baseUrl || "https://j3uursz.xyz"
            return {
                headers: {
                    "Referer": base + "/",
                    "User-Agent": MomoComic.ua
                }
            }
        },

        idMatch: "^\\d{1,8}$",

        onClickTag: (namespace, tag) => {
            const channelParams = {
                "韩漫": "channel:1",
                "同人志": "channel:2",
                "写真": "channel:3",
                "杂志": "channel:4",
                "单行本": "channel:5"
            }
            if (channelParams[tag]) {
                return { page: "category", attributes: { category: tag, param: channelParams[tag] } }
            }
            if (tag === "连载中") {
                return { page: "category", attributes: { category: "连载中", param: "status:false" } }
            }
            if (tag === "已完结") {
                return { page: "category", attributes: { category: "已完结", param: "status:true" } }
            }
            return { page: "search", attributes: { text: tag } }
        },

        link: {
            domains: [
                "j3uursz.xyz", "odvjr4o.com", "mmjuice.xyz", "raxctyoe.xyz",
                "mmero.com", "jaadib2gw.com", "ktqb8idpw.com", "mmhxa.life"
            ],
            linkToId: (url) => {
                const match = String(url || "").match(/\/comics\/(\d+)(?:[/?#]|$)/)
                return match ? match[1] : null
            }
        }
    }

    // ---------- 设置 ----------
    settings = {
        apiDomain: {
            title: "线路切换",
            type: "select",
            options: [
                { value: "1", text: "线路 1" },
                { value: "2", text: "线路 2" },
                { value: "3", text: "线路 3" },
                { value: "4", text: "线路 4" },
                { value: "5", text: "线路 5" }
            ],
            default: "1"
        },
        optimizeNodes: {
            title: "线路检测",
            type: "callback",
            buttonText: "开始检测",
            callback: () => this.optimizeNodes()
        },
        refreshDomains: {
            title: "刷新线路列表",
            type: "callback",
            buttonText: "刷新",
            callback: () => this.refreshDomains(true)
        }
    }

    translation = {
        "zh_CN": {
            "线路切换": "线路切换",
            "线路检测": "线路检测",
            "开始检测": "开始检测",
            "刷新线路列表": "刷新线路列表",
            "刷新": "刷新"
        },
        "zh_TW": {
            "线路切换": "線路切換",
            "线路检测": "線路檢測",
            "开始检测": "開始檢測",
            "刷新线路列表": "刷新線路列表",
            "刷新": "刷新"
        },
        "en": {
            "线路切换": "Route",
            "线路检测": "Route test",
            "开始检测": "Test routes",
            "刷新线路列表": "Refresh route list",
            "刷新": "Refresh"
        }
    }
}
