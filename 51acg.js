class Acgs51 extends ComicSource {
    name = "51漫画"
    key = "acgs51"
    version = "1.1.0"
    minAppVersion = "1.0.0"
    url = "https://137syh.github.io/venera-syh/51acg.js"

    static UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"

    // 内置可用线路（站点使用随机子域 + 泛解析，实际可用域名会变化）
    static BUILTIN_DOMAINS = [
        "https://51acgs.com",
        "https://4zx1o.xuneloza.cc",
        "https://abandon.gehai.cc",
        "https://ability.gehai.cc",
        "https://abandon.xuneloza.cc"
    ]

    // 发布页随机子域使用的词表（兜底）
    static WORDS = [
        "abandon", "ability", "able", "above", "abroad", "absence", "absorb", "abuse",
        "accept", "access", "account", "accuse", "achieve", "acid", "acquire", "across",
        "act", "action", "active", "actor", "actress", "actual", "ad", "adapt",
        "add", "address", "adjust", "admire", "admit", "adopt", "adult", "advance",
        "advice", "advise", "adviser", "affair", "affect", "afford", "afraid", "african",
        "after", "again", "against", "age", "agency", "agenda", "agent", "ago",
        "agree", "ah", "ahead", "aid", "aide", "aids", "air", "airline",
        "airport", "album", "alcohol", "alive", "all", "allow", "ally", "almost",
        "alone", "already", "also", "alter", "always", "am", "amazing", "among",
        "amount", "analyst", "analyze", "ancient", "and", "anger", "angle", "angry",
        "animal", "annual", "another", "answer", "anxiety", "any", "anybody", "anymore",
        "anyone", "anyway", "apart", "appeal", "appear", "apple", "apply", "appoint",
        "approve", "arab", "area", "argue", "arise", "arm", "armed", "army",
        "around", "arrange", "arrest", "arrival", "arrive", "art", "article", "artist",
        "as", "asian", "aside", "ask", "asleep", "aspect", "assault", "assert",
        "assess", "asset", "assign", "assist", "assume", "assure", "at", "athlete",
        "attach", "attack", "attempt", "attend", "attract", "author", "auto", "average",
        "avoid", "award", "aware", "away", "awful", "baby", "back", "bad",
        "badly", "bag", "bake", "balance", "ball", "ban", "band", "bank",
        "bar", "barely", "barrel", "barrier", "base", "basic", "basis", "basket",
        "battery", "battle", "be", "beach", "bean", "bear", "beat", "beauty",
        "because", "become", "bed", "beer", "before", "begin", "behind", "being",
        "belief", "believe", "bell", "belong", "below", "belt", "bench", "bend",
        "beneath", "benefit", "beside", "besides", "best", "bet", "better", "between",
        "beyond", "bible", "big", "bike", "bill", "billion", "bind", "bird",
        "birth", "bit", "bite", "black", "blade", "blame", "blanket", "blind",
        "block", "blood", "blow", "blue", "board", "boat", "body", "bomb",
        "bombing", "bond", "bone", "book", "boom", "boot", "border", "born",
        "borrow", "boss", "both", "bother", "bottle", "bottom", "bowl", "box",
        "boy", "brain", "branch", "brand", "bread", "break", "breast", "breath",
        "breathe", "brick", "bridge", "brief", "briefly", "bright", "bring", "british",
        "broad", "broken", "brother", "brown", "brush", "buck", "budget", "build",
        "bullet", "bunch", "burden", "burn", "bury", "bus", "busy", "but",
        "butter", "buy", "buyer", "by", "cabin", "cabinet", "cable", "cake",
        "call", "camera", "camp", "campus", "can", "cancer", "cap", "capable",
        "capital", "captain", "capture", "car", "carbon", "card", "care", "career",
        "careful", "carrier", "carry", "case", "cash", "cast", "cat", "catch",
        "cause", "ceiling", "cell", "center", "central", "century", "ceo", "certain",
        "chain", "chair"
    ]

    static DOMAIN_TTL = 12 * 60 * 60 * 1000
    static README_URL = "https://gitlab.com/api/v4/projects/513653550%2F51/repository/files/README.md/raw?ref=main"
    static LANDING_URL = "https://51acg1.com/"

    static MAX_LINES = 8

    _domains = null
    _base = null
    _refreshing = null

    // ---------- 线路发现、切换与检测 ----------
    _normalizeDomain(input) {
        let d = String(input || "").trim()
        if (!d) return ""
        if (!/^https?:\/\//i.test(d)) d = "https://" + d
        d = d.replace(/^(https?:\/\/[^\/]+).*$/i, "$1")
        d = d.replace(/\/+$/, "")
        return d
    }

    async _checkDomain(base) {
        const start = Date.now()
        try {
            const res = await this._fetchWithTimeout(base + "/robots.txt", {
                "User-Agent": Acgs51.UA,
                "Accept": "*/*"
            }, 4000)
            if (res && res.status === 200 && typeof res.body === "string"
                && res.body.indexOf("User-agent") !== -1
                && res.body.indexOf("Disallow") !== -1) {
                return Date.now() - start
            }
        } catch (e) { }
        return -1
    }

    _fetchWithTimeout(url, headers, ms) {
        return Promise.race([
            Network.get(url, headers),
            new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))
        ])
    }

    _withTimeout(promise, ms) {
        return Promise.race([
            promise,
            new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))
        ])
    }

    _selectedIndex() {
        let idx = parseInt(this.loadSetting("line")) - 1
        if (isNaN(idx) || idx < 0) idx = 0
        return idx
    }

    _selectedDomain() {
        const list = this._domains || []
        if (list.length === 0) return null
        const idx = this._selectedIndex()
        return list[idx] || list[0]
    }

    _syncBase() {
        const sel = this._selectedDomain()
        if (sel) this._base = sel
    }

    _getOrderedDomains() {
        const list = (this._domains || []).slice(0, Acgs51.MAX_LINES)
        if (list.length === 0) return []
        const sel = this._selectedDomain()
        const ordered = [sel]
        for (let i = 0; i < list.length; i++) {
            if (list[i] !== sel) ordered.push(list[i])
        }
        return ordered
    }

    _applyDomains(list) {
        if (!list || list.length === 0) return false
        this._domains = list.slice(0, Acgs51.MAX_LINES)
        this._syncBase()
        this.saveData("domainCache", { ts: Date.now(), list: this._domains })
        return true
    }

    async _discoverDomains() {
        const candidates = []
        const seen = {}
        const add = (d) => {
            d = this._normalizeDomain(d)
            if (d && !seen[d]) {
                seen[d] = 1
                candidates.push(d)
            }
        }

        Acgs51.BUILTIN_DOMAINS.forEach(add)

        // 1. 官方发布页 README（GitLab）与发布页随机子域（并行，带超时）
        const metaRes = await Promise.all([
            this._fetchWithTimeout(Acgs51.README_URL, {
                "User-Agent": Acgs51.UA,
                "Accept": "*/*"
            }, 4000).catch(() => null),
            this._fetchWithTimeout(Acgs51.LANDING_URL, {
                "User-Agent": Acgs51.UA,
                "Accept": "text/html,*/*"
            }, 4000).catch(() => null)
        ])
        const readmeRes = metaRes[0]
        const landingRes = metaRes[1]

        if (readmeRes && readmeRes.status === 200 && typeof readmeRes.body === "string") {
            const urls = readmeRes.body.match(/https?:\/\/[a-zA-Z0-9.\-]+/g) || []
            for (let i = 0; i < urls.length; i++) {
                const u = urls[i].toLowerCase()
                if (u.indexOf("gitlab") !== -1 || u.indexOf("t.me") !== -1
                    || u.indexOf("x.com") !== -1 || u.indexOf("discord") !== -1
                    || u.indexOf("slaloxaq") !== -1 || u.indexOf("51acg1.com") !== -1
                    || u.indexOf("yvmvbpaxk.cc") !== -1) continue
                add(urls[i])
            }
        }

        let words = Acgs51.WORDS
        if (landingRes && landingRes.status === 200 && typeof landingRes.body === "string") {
            const m = landingRes.body.match(/words\s*=\s*'([^']+)'/)
            if (m) {
                const ws = m[1].split(",").filter((x) => x.length > 1)
                if (ws.length > 10) words = ws
            }
        }

        // 随机子域（gehai.cc / xuneloza.cc 泛解析）
        for (let i = 0; i < 6; i++) {
            const w1 = words[Math.floor(Math.random() * words.length)]
            const w2 = words[Math.floor(Math.random() * words.length)]
            add("https://" + w1 + ".gehai.cc")
            add("https://" + w2 + ".xuneloza.cc")
        }

        const results = await Promise.all(candidates.map(async (d) => {
            const lat = await this._checkDomain(d)
            return lat >= 0 ? { d: d, lat: lat } : null
        }))
        return results.filter((x) => x !== null)
            .sort((a, b) => a.lat - b.lat)
            .map((x) => x.d)
            .slice(0, Acgs51.MAX_LINES)
    }

    async _doRefreshDomains() {
        const ok = await this._discoverDomains()
        if (ok.length > 0) {
            this._applyDomains(ok)
        } else if (!this._domains || this._domains.length === 0) {
            this._domains = []
            this._base = null
        }
    }

    async _refreshDomains() {
        if (this._refreshing) {
            await this._refreshing
            return
        }
        this._refreshing = this._doRefreshDomains()
        try {
            await this._refreshing
        } finally {
            this._refreshing = null
        }
    }

    // 刷新线路列表（设置页按钮）；showConfirmDialog 为 true 时先展示结果再让用户确认应用
    async refreshDomains(showConfirmDialog) {
        if (showConfirmDialog) UI.showMessage("正在刷新线路...")
        const ok = await this._discoverDomains()
        if (showConfirmDialog) {
            if (ok.length === 0) {
                UI.showDialog("更新失败", "未检测到可用线路，请检查网络后重试。", [
                    { text: "关闭", callback: () => { } }
                ])
                return
            }
            let message = "\n"
            for (let i = 0; i < ok.length; i++) {
                message += "线路" + (i + 1) + ":  " + ok[i] + "\n\n"
            }
            UI.showDialog("更新成功", message, [
                { text: "取消", callback: () => { } },
                {
                    text: "应用",
                    callback: () => {
                        this._applyDomains(ok)
                        UI.showMessage("已应用新线路列表\n当前线路：线路" + (this._selectedIndex() + 1) + "\n" + this._selectedDomain())
                    }
                }
            ])
        } else if (ok.length > 0) {
            this._applyDomains(ok)
        }
    }

    // 线路延迟检测与结果面板
    async optimizeNodes() {
        UI.showMessage("正在检测线路延迟...")
        await this._ensureDomains()
        const domains = (this._domains || []).slice(0, Acgs51.MAX_LINES)
        if (domains.length === 0) {
            UI.showDialog("线路检测", "当前没有可用线路，请先刷新线路列表。", [
                { text: "关闭", callback: () => { } }
            ])
            return
        }
        let selectedIdx = this._selectedIndex()
        if (selectedIdx >= domains.length) selectedIdx = 0
        const selected = domains[selectedIdx]

        const results = await Promise.all(domains.map(async (d, i) => {
            const lat = await this._checkDomain(d)
            return { index: i + 1, domain: d, latency: lat, success: lat >= 0 }
        }))
        results.sort((a, b) => {
            if (a.success !== b.success) return a.success ? -1 : 1
            if (!a.success) return a.index - b.index
            return a.latency - b.latency
        })

        let fastestIndex = -1
        for (let i = 0; i < results.length; i++) {
            if (results[i].success) {
                fastestIndex = results[i].index
                break
            }
        }

        let message = "当前线路：线路" + (selectedIdx + 1) + "（" + selected + "）\n\n检测结果：\n\n"
        for (let i = 0; i < results.length; i++) {
            const r = results[i]
            const status = r.success ? (r.latency + " ms") : "连接失败"
            let mark = ""
            if (r.success && r.index === fastestIndex) mark += "  👈 最快"
            if (r.index === selectedIdx + 1) mark += "  （当前线路）"
            message += "线路" + r.index + ": " + r.domain + "\n延迟: " + status + mark + "\n\n"
        }
        if (fastestIndex === -1) message += "所有线路均连接失败，请检查网络后重试。"

        UI.showDialog("线路检测", message, [
            { text: "关闭", callback: () => { } },
            { text: "重新检测", callback: () => setTimeout(() => this.optimizeNodes(), 100) }
        ])
    }

    async _ensureDomains() {
        if (this._domains && this._domains.length > 0) {
            if (!this._base) this._syncBase()
            return this._domains
        }
        const cached = this.loadData("domainCache")
        if (cached && cached.list && cached.list.length > 0 && cached.ts
            && (Date.now() - cached.ts) < Acgs51.DOMAIN_TTL) {
            this._domains = cached.list.slice(0, Acgs51.MAX_LINES)
            this._base = this._selectedDomain()
            return this._domains
        }
        await this._refreshDomains()
        if (this._domains && this._domains.length > 0) this._syncBase()
        return this._domains || []
    }

    _headers(extra) {
        const h = {
            "User-Agent": Acgs51.UA,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
            "Referer": (this._base || "https://51acgs.com") + "/"
        }
        if (extra) {
            for (const k in extra) h[k] = extra[k]
        }
        return h
    }

    _imgHeaders() {
        return {
            "User-Agent": Acgs51.UA,
            "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
            "Referer": (this._base || "https://51acgs.com") + "/"
        }
    }

    async _request(path, opts) {
        opts = opts || {}
        let domains = this._getOrderedDomains().slice(0, 5)
        if (domains.length === 0) {
            await this._ensureDomains()
            domains = this._getOrderedDomains().slice(0, 5)
        }
        if (domains.length === 0) {
            throw new Error("无法连接 51漫画，请检查网络后重试")
        }
        let lastErr = null
        for (let round = 0; round < 2; round++) {
            for (let i = 0; i < domains.length; i++) {
                const base = domains[i]
                try {
                    const url = path.indexOf("http://") === 0 || path.indexOf("https://") === 0 ? path : base + path
                    const headers = this._headers(opts.headers || {})
                    let res
                    if (opts.method === "POST") {
                        res = await this._withTimeout(Network.post(url, headers, opts.body || ""), 10000)
                    } else {
                        res = await this._withTimeout(Network.get(url, headers), 10000)
                    }
                    if (res && res.status >= 200 && res.status < 300) {
                        this._base = base
                        return res
                    }
                    lastErr = new Error("HTTP " + (res ? res.status : "unknown"))
                    if (res && res.status === 404) return res
                } catch (e) {
                    lastErr = e
                }
            }
            if (round === 0) {
                await this._refreshDomains()
                domains = this._getOrderedDomains().slice(0, 5)
                if (domains.length === 0) break
            }
        }
        throw lastErr || new Error("网络请求失败")
    }

    async _getHtml(path) {
        const res = await this._request(path)
        if (!res || res.status !== 200) throw new Error("HTTP " + (res ? res.status : "unknown"))
        return res.body
    }

    _getToken() {
        return this.loadData("token") || ""
    }

    async _api(path) {
        // 用户相关 GET 接口加时间戳，避免 CDN/客户端缓存导致收藏、点赞状态不同步
        if (path.indexOf("/user/") === 0 && path.indexOf("_t=") === -1) {
            path += (path.indexOf("?") === -1 ? "?" : "&") + "_t=" + Date.now()
        }
        const headers = {
            "Accept": "application/json, text/javascript, */*; q=0.01",
            "X-Requested-With": "XMLHttpRequest"
        }
        const token = this._getToken()
        if (token) headers["Authorization"] = token
        const res = await this._request(path, { headers: headers })
        let json = null
        try {
            json = JSON.parse(res.body)
        } catch (e) {
            throw new Error("服务器返回异常")
        }
        if (json.status === 403 || json.status === 110) {
            this.saveData("token", "")
            throw new Error("Login expired")
        }
        if (json.status !== 1) throw new Error(json.msg || "请求失败")
        return json.data
    }

    async _postForm(path, body) {
        const headers = {
            "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            "Accept": "application/json, text/javascript, */*; q=0.01",
            "X-Requested-With": "XMLHttpRequest"
        }
        const token = this._getToken()
        if (token) headers["Authorization"] = token
        const res = await this._request(path, { method: "POST", body: body, headers: headers })
        let json = null
        try {
            json = JSON.parse(res.body)
        } catch (e) {
            throw new Error("服务器返回异常")
        }
        if (json.status === 403 || json.status === 110) {
            this.saveData("token", "")
            throw new Error("Login expired")
        }
        if (json.status !== 1) throw new Error(json.msg || "请求失败")
        return json.data
    }

    // ---------- 图片地址处理 ----------
    // 站点图片为 AES 加密的 .bnc/.jpeg 等，站点自带的 /social-cover 接口可服务端解密并原样输出
    _proxy(url) {
        if (!url) return url
        url = String(url).trim()
        if (url.indexOf("data:") === 0) return url
        if (url.indexOf("/social-cover/") !== -1) return url
        const m = url.match(/^https?:\/\/[^\/]+(\/[^?#]*)/)
        if (!m) return url
        const path = m[1]
        const em = path.match(/\.[A-Za-z0-9]+$/)
        if (!em) return url
        const ext = em[0]
        let b64 = ""
        try {
            b64 = Convert.encodeBase64(Convert.encodeUtf8(path))
                .replace(/\+/g, "-")
                .replace(/\//g, "_")
                .replace(/=+$/, "")
        } catch (e) {
            return url
        }
        return (this._base || "https://51acgs.com") + "/social-cover/" + b64 + ext
    }

    _makeImageRetry(url) {
        let tried = 0
        return () => {
            const m = url.match(/^(https?:\/\/[^\/]+)(\/social-cover\/.+)$/)
            if (!m) return null
            const domains = (this._domains || []).slice(0, 5)
            while (tried < domains.length) {
                const d = domains[tried]
                tried++
                if (d !== m[1]) {
                    return {
                        url: d + m[2],
                        headers: this._imgHeaders(),
                        onLoadFailed: this._makeImageRetry(url)
                    }
                }
            }
            return null
        }
    }

    // ---------- 列表解析 ----------
    _parseCards(root) {
        const list = []
        const seen = {}
        const links = root.querySelectorAll('a[href^="/comic/"]')
        for (let i = 0; i < links.length; i++) {
            const a = links[i]
            const attrs = a.attributes
            const href = attrs["href"] || ""
            const m = href.match(/^\/comic\/(\d+)$/)
            if (!m) continue
            const id = m[1]
            if (seen[id]) continue
            const img = a.querySelector("img")
            if (!img) continue
            const ia = img.attributes
            let cover = ia["data-src"] || ia["src"] || ""
            if (!cover || cover.indexOf("loading.png") !== -1) continue
            let title = (ia["alt"] || "").trim()
            if (!title) title = (a.text || "").trim()
            if (!title) continue
            seen[id] = 1
            list.push(new Comic({
                id: id,
                title: title,
                cover: this._proxy(cover),
                description: ""
            }))
        }
        return list
    }

    _parseCardsFromHtml(html) {
        const doc = new HtmlDocument(html)
        const box = doc.querySelector(".comicRwdList") || doc
        const comics = this._parseCards(box)
        doc.dispose()
        return comics
    }

    _calcMaxPage(html, page) {
        let max = page
        const re = /[?&](?:amp;)?page=(\d+)/g
        let m
        while ((m = re.exec(html)) !== null) {
            const n = parseInt(m[1], 10)
            if (!isNaN(n) && n > max) max = n
        }
        const nm = html.match(/"numberOfItems":(\d+)/)
        if (nm) {
            const total = parseInt(nm[1], 10)
            if (total > 60) {
                const mp = Math.ceil(total / 60)
                if (mp > max) max = mp
            }
        }
        if (html.indexOf('rel="next"') !== -1 && max < page + 1) max = page + 1
        return max
    }

    _escapeHtml(s) {
        return String(s || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
    }

    // ---------- 账号 ----------
    account = {
        login: async (account, pwd) => {
            const body = "username=" + encodeURIComponent(account) + "&password=" + encodeURIComponent(pwd)
            const data = await this._postForm("/login/login_ajax", body)
            if (!data || !data.token) throw new Error("登录失败：未返回登录凭证")
            this.saveData("token", data.token)
            this.saveData("userInfo", data)
            return "ok"
        },

        logout: () => {
            this.saveData("token", "")
            this.saveData("userInfo", null)
            const bases = (this._domains || []).slice(0, 5)
            if (this._base) bases.unshift(this._base)
            for (let i = 0; i < bases.length; i++) {
                try { Network.deleteCookies(bases[i]) } catch (e) { }
            }
        },

        registerWebsite: null
    }

    // ---------- 探索 ----------
    explore = [
        {
            title: "51漫画",
            type: "multiPartPage",
            load: async (page) => {
                const html = await this._getHtml("/")
                const doc = new HtmlDocument(html)
                const result = []
                const wraps = doc.querySelectorAll(".indexTitleWrap")
                for (let i = 0; i < wraps.length; i++) {
                    const w = wraps[i]
                    const h2 = w.querySelector("h2")
                    let title = h2 ? (h2.text || "").replace(/\s+/g, " ").trim() : ""
                    if (!title || title.indexOf("精选文章") !== -1 || title === "热门类别") continue
                    let section = null
                    const parent = w.parent
                    if (parent && parent.querySelectorAll(".indexTitleWrap").length === 1) {
                        section = parent
                    }
                    if (!section) section = w.nextElementSibling
                    if (!section) continue
                    const comics = this._parseCards(section)
                    if (comics.length === 0) continue
                    const more = w.querySelector("a")
                    const moreHref = more ? (more.attributes["href"] || "") : ""
                    let viewMore
                    if (moreHref === "/comic/hot/thisweek") {
                        viewMore = { page: "category", attributes: { category: "本周热门", param: "hot-thisweek" } }
                    } else if (moreHref === "/comic/new/thisweek") {
                        viewMore = { page: "category", attributes: { category: "本周新品", param: "new-thisweek" } }
                    } else if (moreHref === "/recommend/comic") {
                        viewMore = { page: "category", attributes: { category: "小编推荐", param: "recommend" } }
                    } else if (moreHref.indexOf("/tags/") === 0) {
                        viewMore = { page: "search", attributes: { text: title } }
                    }
                    result.push({ title: title, comics: comics, viewMore: viewMore })
                }
                doc.dispose()
                return result
            }
        },
        {
            title: "排行榜",
            type: "multiPartPage",
            load: async (page) => {
                const targets = [
                    { title: "本周热门", path: "/comic/hot/thisweek" },
                    { title: "本周新品", path: "/comic/new/thisweek" }
                ]
                const htmls = await Promise.all(targets.map((t) => this._getHtml(t.path).catch(() => null)))
                const result = []
                for (let i = 0; i < targets.length; i++) {
                    if (!htmls[i]) continue
                    const comics = this._parseCardsFromHtml(htmls[i])
                    if (comics.length > 0) {
                        result.push({ title: targets[i].title, comics: comics })
                    }
                }
                return result
            }
        }
    ]

    // ---------- 分类 ----------
    category = {
        title: "51漫画",
        parts: [
            {
                name: "分类",
                type: "fixed",
                categories: [
                    "全部漫画", "腿控足交", "制服诱惑", "熟女人妻", "兽耳娘", "小魅魔",
                    "DIY系列", "萝莉控", "正太控", "援交卖淫", "丝袜控", "无修正",
                    "全彩A漫", "夏日系列", "胸部合集", "怀孕合集", "多人群交", "韩国H漫",
                    "日本H漫", "性玩具", "拘束监禁", "GL百合", "异种族", "家庭乱伦",
                    "校园系列", "肛门肛交", "双性扶他", "调教凌辱", "职场系列", "NTR", "BL耽美"
                ],
                categoryParams: [
                    "all", "21", "47", "46", "33", "32",
                    "31", "30", "29", "28", "27", "26",
                    "25", "24", "23", "22", "2", "19",
                    "18", "17", "15", "13", "12", "10",
                    "9", "8", "7", "6", "5", "4", "3"
                ],
                itemType: "category"
            },
            {
                name: "排行榜",
                type: "fixed",
                categories: [
                    "本周热门", "上周热门", "两周前热门", "历史热门",
                    "本周新品", "上周新品", "两周前新品", "历史新品",
                    "小编推荐"
                ],
                categoryParams: [
                    "hot-thisweek", "hot-lastweek", "hot-twoweeksago", "hot-all",
                    "new-thisweek", "new-lastweek", "new-twoweeksago", "new-all",
                    "recommend"
                ],
                itemType: "category"
            }
        ],
        enableRankingPage: true
    }

    categoryComics = {
        load: async (category, param, options, page) => {
            param = param || ""
            let url
            let singlePage = false
            if (param === "all") {
                const sort = (options && options[0]) || "new"
                url = "/browser/comic?sort=" + sort + "&limit=60"
                if (page > 1) url += "&page=" + page
            } else if (param.indexOf("hot-") === 0 || param.indexOf("new-") === 0) {
                const dash = param.indexOf("-")
                const type = param.substring(0, dash)
                const tab = param.substring(dash + 1)
                url = tab === "all" ? "/comic/" + type : "/comic/" + type + "/" + tab
                singlePage = true
            } else if (param === "recommend") {
                url = "/recommend/comic"
                singlePage = true
            } else {
                url = "/category/" + param
                if (page > 1) url += "?page=" + page
            }
            if (singlePage && page > 1) {
                return { comics: [], maxPage: 1 }
            }
            const html = await this._getHtml(url)
            const comics = this._parseCardsFromHtml(html)
            const maxPage = singlePage ? 1 : this._calcMaxPage(html, page)
            return { comics: comics, maxPage: maxPage }
        },
        optionList: [
            {
                options: ["new-最新", "hot-最热"],
                label: "排序",
                showWhen: ["全部漫画"]
            }
        ],
        ranking: {
            options: [
                "hot-本周热门",
                "new-本周新品",
                "recommend-小编推荐"
            ],
            load: async (option, page) => {
                if (page > 1) return { comics: [], maxPage: 1 }
                let url
                if (option === "hot") url = "/comic/hot/thisweek"
                else if (option === "new") url = "/comic/new/thisweek"
                else url = "/recommend/comic"
                const html = await this._getHtml(url)
                return { comics: this._parseCardsFromHtml(html), maxPage: 1 }
            }
        }
    }

    // ---------- 搜索 ----------
    search = {
        load: async (keyword, options, page) => {
            keyword = (keyword || "").trim()
            const sort = (options && options[0]) || "new"
            let url = "/search/result/comics?keyword=" + encodeURIComponent(keyword)
                + "&limit=60&type=comics&sort=" + sort
            if (page > 1) url += "&page=" + page
            const html = await this._getHtml(url)
            const comics = this._parseCardsFromHtml(html)
            return { comics: comics, maxPage: this._calcMaxPage(html, page) }
        },
        optionList: [
            {
                type: "select",
                options: ["new-最新", "hot-最热"],
                label: "排序"
            }
        ]
    }

    // ---------- 收藏 ----------
    favorites = {
        multiFolder: false,

        addOrDelFavorite: async (comicId, folderId, isAdding, favoriteId) => {
            if (!this._getToken()) throw new Error("Login expired")
            const id = String(comicId)
            const st = await this._api("/user/is_favorite?media_id=" + encodeURIComponent(id) + "&media_type=1&_t=" + Date.now())
            const cur = !!(st && st.status)
            if (cur !== !!isAdding) {
                // 站点写操作必须用 POST；GET 可能命中缓存，导致取消收藏没有真正生效
                const res = await this._postForm("/user/favorite_media", "media_id=" + encodeURIComponent(id) + "&media_type=1")
                const now = res && res.status && res.status.is_favorite !== undefined ? !!res.status.is_favorite : null
                if (now !== null && now !== !!isAdding) {
                    throw new Error(isAdding ? "收藏失败，请重试" : "取消收藏失败，请重试")
                }
                if (now === null) {
                    const st2 = await this._api("/user/is_favorite?media_id=" + encodeURIComponent(id) + "&media_type=1&_t=" + Date.now())
                    if (!!(st2 && st2.status) !== !!isAdding) {
                        throw new Error(isAdding ? "收藏失败，请重试" : "取消收藏失败，请重试")
                    }
                }
            }
            return "ok"
        },

        loadFolders: async (comicId) => {
            const folders = { "0": "我的收藏" }
            let favorited = []
            if (comicId && this._getToken()) {
                try {
                    const st = await this._api("/user/is_favorite?media_id=" + encodeURIComponent(comicId) + "&media_type=1&_t=" + Date.now())
                    if (st && st.status) favorited = ["0"]
                } catch (e) {
                    if (String(e && e.message).indexOf("Login expired") !== -1) throw e
                }
            }
            return { folders: folders, favorited: favorited }
        },

        addFolder: async (name) => {
            throw new Error("该源不支持自定义收藏夹")
        },

        deleteFolder: async (folderId) => {
            throw new Error("该源不支持自定义收藏夹")
        },

        loadComics: async (page, folder) => {
            if (!this._getToken()) throw new Error("Login expired")
            let url = "/user/favorite_ajax?type=1&limit=20"
            if (page > 1) url += "&page=" + page
            const data = await this._api(url)
            const items = (data && data.data) || []
            const comics = []
            for (let i = 0; i < items.length; i++) {
                const e = items[i] || {}
                if (!e.id) continue
                comics.push(new Comic({
                    id: String(e.id),
                    title: e.name || "",
                    cover: this._proxy(e.cover_url || ""),
                    description: e.description || ""
                }))
            }
            const maxPage = parseInt(data && data.page_count, 10) || page
            return { comics: comics, maxPage: maxPage }
        }
    }

    // ---------- 漫画详情 ----------
    comic = {
        loadInfo: async (id) => {
            id = String(id)
            const html = await this._getHtml("/comic/" + id)
            const doc = new HtmlDocument(html)

            const titleEl = doc.querySelector("#comic_title")
            let title = titleEl ? (titleEl.text || "").trim() : ""
            if (!title) {
                const tm = html.match(/<title>([\s\S]*?)<\/title>/)
                if (tm) title = tm[1].split(" - ")[0].trim()
            }

            const coverEl = doc.querySelector("#comicMainImg")
            let cover = ""
            if (coverEl) {
                const ca = coverEl.attributes
                cover = ca["data-src"] || ca["src"] || ""
            }
            if (!cover) {
                const om = html.match(/<meta property="og:image" content="([^"]+)"/)
                if (om) cover = om[1]
            }
            cover = this._proxy(cover)

            const authorEl = doc.querySelector(".comic-author-link")
            const author = authorEl ? (authorEl.text || "").trim() : ""

            const descEl = doc.querySelector(".comic-cate-intor")
            let description = descEl ? (descEl.text || "").trim() : ""
            if (!description) {
                const dm = html.match(/<meta name="description" content="([^"]+)"/)
                if (dm) description = dm[1].trim()
            }

            const tags = []
            const tagSeen = {}
            const tagEls = doc.querySelectorAll('.detail-tags a[href^="/tags/"]')
            for (let i = 0; i < tagEls.length; i++) {
                const t = (tagEls[i].text || "").trim()
                if (t && t !== "+" && !tagSeen[t]) {
                    tagSeen[t] = 1
                    tags.push(t)
                }
            }

            // 章节列表（优先使用页面内嵌 JSON）
            const chapters = {}
            let chapterCount = 0
            let rm = html.match(/const data_range_data\s*=\s*(\[[\s\S]*?\]);\s*\n/)
            if (!rm) rm = html.match(/const data_range_data\s*=\s*(\[[\s\S]*?\]);/)
            if (rm) {
                try {
                    const ranges = JSON.parse(rm[1])
                    for (let i = 0; i < ranges.length; i++) {
                        const eps = ranges[i].episodes || []
                        for (let j = 0; j < eps.length; j++) {
                            const ep = eps[j] || {}
                            if (!ep.id) continue
                            chapterCount++
                            const name = (ep.name || "").trim() || ("第" + chapterCount + "话")
                            chapters[String(ep.id)] = name
                        }
                    }
                } catch (e) { }
            }
            if (Object.keys(chapters).length === 0) {
                const btns = doc.querySelectorAll(".episode-btn")
                for (let i = 0; i < btns.length; i++) {
                    const a = btns[i].attributes
                    const eid = a["data-episode-id"]
                    if (!eid) continue
                    chapterCount++
                    const name = (btns[i].text || "").trim() || (a["data-episode"] || "").trim() || ("第" + chapterCount + "话")
                    chapters[String(eid)] = name
                }
            }

            // 统计信息
            const statEls = doc.querySelectorAll(".synopsisBtn")
            let likesCount = 0
            let rating = 0
            for (let i = 0; i < statEls.length; i++) {
                const sa = statEls[i].attributes
                const t = sa["data-type"]
                if (t === "like") {
                    const n = parseInt(sa["data-number"], 10)
                    if (!isNaN(n) && n > likesCount) likesCount = n
                } else if (t === "good") {
                    const n = parseFloat(sa["data-number"])
                    if (!isNaN(n) && n > rating) rating = n
                }
            }

            let updateTime = ""
            let uploadTime = ""
            const um = html.match(/更新时间：\s*([0-9]{4}-[0-9]{2}-[0-9]{2})/)
            if (um) updateTime = um[1]
            const pm = html.match(/发布时间：\s*([0-9]{4}-[0-9]{2}-[0-9]{2})/)
            if (pm) uploadTime = pm[1]

            const ccEl = doc.querySelector(".dc-tab-count")
            let commentCount = 0
            if (ccEl) {
                const n = parseInt((ccEl.text || "").trim(), 10)
                if (!isNaN(n)) commentCount = n
            }

            // 相关作品
            const recommend = []
            const recSeen = {}
            const recEls = doc.querySelectorAll('ul.comic-list a[href^="/comic/"]')
            for (let i = 0; i < recEls.length; i++) {
                const a = recEls[i]
                const ra = a.attributes
                const hm = (ra["href"] || "").match(/^\/comic\/(\d+)$/)
                if (!hm) continue
                const rid = hm[1]
                if (rid === id || recSeen[rid]) continue
                const img = a.querySelector("img")
                if (!img) continue
                const ia = img.attributes
                const rc = ia["data-src"] || ia["src"] || ""
                if (!rc || rc.indexOf("loading.png") !== -1) continue
                let rtitle = (ia["alt"] || "").trim()
                if (!rtitle) {
                    const h3 = a.querySelector("h3")
                    if (h3) rtitle = (h3.text || "").trim()
                }
                if (!rtitle) rtitle = (a.text || "").trim()
                if (!rtitle) continue
                recSeen[rid] = 1
                recommend.push(new Comic({
                    id: rid,
                    title: rtitle,
                    cover: this._proxy(rc),
                    description: ""
                }))
            }

            doc.dispose()

            // 登录状态
            let isFavorite = false
            let isLiked = false
            if (this._getToken()) {
                const st = await this._api("/user/is_favorite?media_id=" + id + "&media_type=1&_t=" + Date.now()).catch(() => null)
                isFavorite = !!(st && st.status)
                if (this._getToken()) {
                    const lk = await this._api("/user/is_like?media_ids%5B%5D=" + id + "&media_type=1&_t=" + Date.now()).catch(() => null)
                    isLiked = !!(lk && lk.status)
                }
            }

            const tagMap = {}
            if (author) tagMap["作者"] = [author]
            if (tags.length > 0) tagMap["标签"] = tags

            return new ComicDetails({
                title: title,
                cover: cover,
                description: description,
                tags: tagMap,
                chapters: chapters,
                recommend: recommend,
                isFavorite: isFavorite,
                isLiked: isLiked,
                likesCount: likesCount,
                commentCount: commentCount,
                updateTime: updateTime,
                uploadTime: uploadTime,
                subId: "1",
                stars: rating > 0 ? rating / 2 : null,
                url: (this._base || "https://51acgs.com") + "/comic/" + id
            })
        },

        loadEp: async (comicId, epId) => {
            if (!epId) {
                const info = await this.comic.loadInfo(comicId)
                const keys = Object.keys(info.chapters || {})
                if (keys.length === 0) throw new Error("该漫画没有可用章节")
                epId = keys[0]
            }
            const html = await this._getHtml("/comic/" + comicId + "/chapter/" + epId)
            const doc = new HtmlDocument(html)
            const imgs = doc.querySelectorAll(".comics img")
            const images = []
            const seen = {}
            for (let i = 0; i < imgs.length; i++) {
                const a = imgs[i].attributes
                let src = a["data-src"] || a["src"] || ""
                if (!src) continue
                if (src.indexOf("/static/web/images/") !== -1 || src.indexOf("loading.png") !== -1) continue
                const key = src + "|" + (a["alt"] || "")
                if (seen[key]) continue
                seen[key] = 1
                images.push(this._proxy(src))
            }
            doc.dispose()
            if (images.length === 0) throw new Error("该章节没有可显示的图片")
            return { images: images }
        },

        onImageLoad: (url, comicId, epId) => {
            return {
                headers: this._imgHeaders(),
                onLoadFailed: this._makeImageRetry(url)
            }
        },

        onThumbnailLoad: (url) => {
            return { headers: this._imgHeaders() }
        },

        starRating: async (id, rating) => {
            if (!this._getToken()) throw new Error("Login expired")
            const body = "type=1&media_id=" + encodeURIComponent(id) + "&score=" + rating
            await this._postForm("/user/score_media", body)
            return "ok"
        },

        likeComic: async (id, isLike) => {
            if (!this._getToken()) throw new Error("Login expired")
            const sid = String(id)
            // Venera 传入的 isLike 是当前状态，站点 like_media 是 toggle 接口，目标状态为取反
            const desired = !isLike
            const lk = await this._api("/user/is_like?media_ids%5B%5D=" + sid + "&media_type=1&_t=" + Date.now())
            const cur = !!(lk && lk.status)
            if (cur !== desired) {
                // 站点写操作必须用 POST；GET 可能命中缓存，导致点赞/取消点赞没有效果
                const res = await this._postForm("/user/like_media", "media_id=" + encodeURIComponent(sid) + "&media_type=1")
                const st = res && res.status
                const now = st && st.is_like !== undefined ? !!st.is_like : null
                if (now !== null && now !== desired) {
                    throw new Error(desired ? "点赞失败，请重试" : "取消点赞失败，请重试")
                }
                if (now === null) {
                    const lk2 = await this._api("/user/is_like?media_ids%5B%5D=" + sid + "&media_type=1&_t=" + Date.now())
                    if (!!(lk2 && lk2.status) !== desired) {
                        throw new Error(desired ? "点赞失败，请重试" : "取消点赞失败，请重试")
                    }
                }
            }
            return "ok"
        },

        loadComments: async (comicId, subId, page, replyTo) => {
            const type = subId || "1"
            const body = "type=" + type
                + "&medium_id=" + encodeURIComponent(comicId)
                + "&page=" + page
                + "&limit=20"
                + "&parent_id=" + (replyTo ? encodeURIComponent(replyTo) : "")
                + "&sort=desc"
            const data = await this._postForm("/w2.php/Comment/getListComment", body)
            const list = (data && data.list) || []
            const comments = []
            for (let i = 0; i < list.length; i++) {
                const e = list[i] || {}
                const ui = e.user_info || {}
                comments.push(new Comment({
                    id: String(e.id),
                    userName: ui.nickname || "",
                    avatar: ui.avatar ? this._proxy(ui.avatar) : null,
                    content: this._escapeHtml(e.content || "").replace(/\n/g, "<br>"),
                    time: e.created_at || "",
                    isLiked: !!e.is_like,
                    replyCount: parseInt(e.reply_num, 10) || 0
                }))
            }
            const total = parseInt(data && data.total, 10) || 0
            return { comments: comments, maxPage: Math.max(1, Math.ceil(total / 20)) }
        },

        sendComment: async (comicId, subId, content, replyTo) => {
            if (!this._getToken()) throw new Error("Login expired")
            const type = subId || "1"
            const body = "medium_id=" + encodeURIComponent(comicId)
                + "&type=" + type
                + "&content=" + encodeURIComponent(content)
                + "&parent_id=" + (replyTo ? encodeURIComponent(replyTo) : "")
                + "&reply_user_id="
            await this._postForm("/w2.php/Comment/addComment", body)
            return "ok"
        },

        idMatch: "^(?:\\d+|https?://[^/]+/comic/\\d+)$",

        onClickTag: (namespace, tag) => {
            return { page: "search", attributes: { text: tag } }
        },

        link: {
            domains: ["51acgs.com", "51acg1.com", "gehai.cc", "xuneloza.cc"],
            linkToId: (url) => {
                const m = String(url).match(/\/comic\/(\d+)/)
                return m ? m[1] : null
            }
        },

        enableTagsTranslate: false
    }

    // ---------- 设置 ----------
    settings = {
        line: {
            title: "Line",
            type: "select",
            options: [
                { value: "1", text: "线路 1" },
                { value: "2", text: "线路 2" },
                { value: "3", text: "线路 3" },
                { value: "4", text: "线路 4" },
                { value: "5", text: "线路 5" },
                { value: "6", text: "线路 6" },
                { value: "7", text: "线路 7" },
                { value: "8", text: "线路 8" }
            ],
            default: "1"
        },
        refreshDomains: {
            title: "Refresh Domain List",
            type: "callback",
            buttonText: "Refresh",
            callback: () => this.refreshDomains(true)
        },
        optimizeNodes: {
            title: "Node Test",
            type: "callback",
            buttonText: "Start Test",
            callback: () => this.optimizeNodes()
        }
    }

    translation = {
        "zh_CN": {
            "Line": "线路切换",
            "Refresh Domain List": "刷新线路列表",
            "Refresh": "刷新",
            "Node Test": "线路检测",
            "Start Test": "开始检测",
            "全部漫画": "全部漫画",
            "最新": "最新",
            "最热": "最热",
            "排序": "排序"
        },
        "zh_TW": {
            "Line": "線路切換",
            "Refresh Domain List": "刷新線路列表",
            "Refresh": "刷新",
            "Node Test": "線路檢測",
            "Start Test": "開始檢測",
            "全部漫画": "全部漫畫",
            "最新": "最新",
            "最熱": "最熱",
            "排序": "排序"
        },
        "en": {
            "Line": "Line",
            "Refresh Domain List": "Refresh Domain List",
            "Refresh": "Refresh",
            "Node Test": "Node Test",
            "Start Test": "Start Test"
        }
    }
}
