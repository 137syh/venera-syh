class JM extends ComicSource {
    name = "禁漫天堂X"
    key = "jmx"
    version = "2.2.0"
    minAppVersion = "1.6.0"

    static jmVersion = "2.1.7"
    static jmPkgName = "com.example.app"
    url = "https://137syh.github.io/venera-syh/jmcomic.js"

    dailyCheckInInProgress = false
    _shuntMapping = null
    _activeApiIndex = 0
    _userActive = false
    _reloginLock = false
    _folderCache = null

    static fallbackServers = [
        "www.cdnhjk.net",
        "www.cdngwc.cc",
        "www.cdngwc.net",
        "www.cdngwc.club",
        "www.cdnutc.me",
        "www.cdnutc.club",
        "www.cdnutc.cc",
    ];
    static extraServers = [
        "www.cdntwice.org",
        "www.cdnsha.org",
        "www.cdnaspa.cc",
        "www.cdnntr.cc",
    ];
    static apiDomains = [...JM.fallbackServers, ...JM.extraServers];
    static domainServerUrls = [
        "https://rup4a04-c01.tos-ap-southeast-1.bytepluses.com/newsvr-2025.txt",
        "https://rup4a04-c02.tos-cn-hongkong.bytepluses.com/newsvr-2025.txt",
        "https://rup4a04-c03.tos-cn-beijing.bytepluses.com.cn/newsvr-2025.txt",
    ]
    static imageUrl = "https://cdn-msp.jmapiproxy1.cc"
    static fallbackImageUrls = [
        "https://cdn-msp.jmapiproxy1.cc",
        "https://cdn-msp.jmapiproxy2.cc",
        "https://cdn-msp.jmapiproxy3.cc",
        "https://cdn-msp.jmapinodeudzn.net",
        "https://cdn-msp.jmapinodeudzn.cc",
    ]

    static ua = "Mozilla/5.0 (Linux; Android 10; K; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/130.0.0.0 Mobile Safari/537.36"

    get ua() {
        return JM.ua;
    }

    get baseUrl() {
        let index = parseInt(this.loadSetting('apiDomain')) - 1;
        if (isNaN(index) || index < 0 || index >= JM.apiDomains.length) {
            index = this._fallbackApiIndex();
        }
        this._activeApiIndex = index;
        return `https://${JM.apiDomains[index]}`;
    }

    _fallbackApiIndex() {
        const prefer = "www.cdngwc.net"
        let i = JM.apiDomains.indexOf(prefer)
        return i >= 0 ? i : 0
    }

    _mergeDomainPools(list) {
        const seen = new Set()
        const out = []
        for (let d of [...JM.fallbackServers, ...JM.extraServers, ...(list || [])]) {
            if (!d || seen.has(d)) continue
            seen.add(d)
            out.push(d)
        }
        return out
    }

    _getAllTestDomains() {
        return this._mergeDomainPools(JM.apiDomains)
    }

    _resolveBaseUrls() {
        return this._getAllTestDomains()
    }

    _rebuildUrlCandidates(url) {
        try {
            const m = url.match(/^(https:\/\/[^/]+)(\/.*)?$/)
            if (!m) return [url]
            const host = m[1]
            const path = m[2] || ""
            const list = []
            const seen = new Set()
            if (host.indexOf("https://") === 0) {
                list.push(host + path)
                seen.add(host)
            }
            for (let d of this._resolveBaseUrls()) {
                const h = `https://${d}`
                if (seen.has(h)) continue
                seen.add(h)
                list.push(h + path)
            }
            return list.length > 0 ? list : [url]
        } catch (e) {
            return [url]
        }
    }

    get imageUrl() {
        return JM.imageUrl
    }

    overwriteApiDomains(domains) {
        if (domains.length != 0) JM.apiDomains = domains
    }

    overwriteImgUrl(url) {
        if (url.length != 0) JM.imageUrl = url
    }

    isNum(str) {
        return /^\d+$/.test(str)
    }

    get baseHeaders() {
        return {
            "Accept": "*/*",
            "Accept-Encoding": "gzip, deflate, br, zstd",
            "Accept-Language": "zh-CN,zh;q=0.9,en-US;q=0.8,en;q=0.7",
            "Connection": "keep-alive",
            "Origin": "https://localhost",
            "Referer": "https://localhost/",
            "Sec-Fetch-Dest": "empty",
            "Sec-Fetch-Mode": "cors",
            "Sec-Fetch-Site": "cross-site",
            "X-Requested-With": JM.jmPkgName,
        }
    }

    getApiHeaders(time) {
        const jmAuthKey = "18comicAPPContent"
        let token = Convert.md5(Convert.encodeUtf8(`${time}${jmAuthKey}`))

        return {
            ...this.baseHeaders,
            "Authorization": "Bearer",
            "Sec-Fetch-Storage-Access": "active",
            "token": Convert.hexEncode(token),
            "tokenparam": `${time},${JM.jmVersion}`,
            "User-Agent": this.ua,
        }
    }

    getImgHeaders() {
        return {
            "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
            "Accept-Encoding": "gzip, deflate, br, zstd",
            "Accept-Language": "zh-CN,zh;q=0.9,en-US;q=0.8,en;q=0.7",
            "Connection": "keep-alive",
            "Referer": "https://localhost/",
            "Sec-Fetch-Dest": "image",
            "Sec-Fetch-Mode": "no-cors",
            "Sec-Fetch-Site": "cross-site",
            "Sec-Fetch-Storage-Access": "active",
            "User-Agent": this.ua,
            "X-Requested-With": JM.jmPkgName,
        }
    }

    getCoverUrl(id) {
        return `${this.imageUrl}/media/albums/${id}_3x4.jpg`
    }

    getImageUrl(id, imageName) {
        return `${this.imageUrl}/media/photos/${id}/${imageName}`
    }

    getAvatarUrl(imageName) {
        return `${this.imageUrl}/media/users/${imageName}`
    }

    _normalizeComicId(input) {
        if (input == null) return input
        let id = String(input).trim()
        if (/^[Jj][Mm]/.test(id)) {
            id = id.substring(2)
        }
        let colonIdx = Math.max(id.indexOf(':'), id.indexOf('：'));
        if (colonIdx !== -1) {
            let afterColon = id.substring(colonIdx + 1);
            let numbers = afterColon.match(/\d+/g);
            if (numbers) {
                let combined = numbers.join('');
                if (combined.length >= 5) {
                    return combined;
                }
            }
        } else if (!/^\d+$/.test(id)) {
            let numbers = id.match(/\d+/g);
            if (numbers) {
                let combined = numbers.join('');
                if (combined.length >= 5) {
                    return combined;
                }
            }
        }
        if (!/^\d+$/.test(id)) {
            let idMatch = id.match(/(\d{5,})/);
            if (idMatch) {
                return idMatch[1];
            }
        }
        return id;
    }

    _sanitizeHtml(html) {
        if (!html || typeof html !== 'string') return html || '';
        const allowed = ['a', 'b', 'i', 'u', 's', 'br', 'span', 'img'];
        const keep = new RegExp('</?(?:' + allowed.join('|') + ')\\b[^>]*>', 'gi');
        const strip = /<[^>]+>/gi;
        return html.replace(keep, '\x00$&\x00').replace(strip, '').replace(/\x00/g, '');
    }

    // ---------- 初始化 ----------
    async init() {
        this._backgroundReady = false;
        this._userActive = false;
        setTimeout(() => this._initBackground(), 10000);
    }

    async _initBackground() {
        if (this._backgroundReady) return;
        try {
            if (this._userActive) return;
            if (this.loadSetting('refreshDomainsOnStart')) await this.refreshApiDomains(false);
            if (this._userActive) return;
            await this.refreshImgUrl(false);
            if (this._userActive) return;
            await this._autoLogin();
            if (this.loadSetting("dailyCheckInTask")) {
                if (this._userActive) return;
                this.dailyCheckIn(true).catch(() => {});
            }
            this._backgroundReady = true;
        } catch (e) {
            console.log("后台初始化失败:", e);
        }
    }

    // ---------- 启动时验证登录状态 ----------
    async _autoLogin() {
        try {
            const valid = await this._verifyLogin();
            if (valid) {
                console.log("登录状态有效");
                return;
            }
        } catch (e) {
            console.log("Cookie 验证失败:", e);
        }
        console.log("未登录或登录已过期");
    }

    async _verifyLogin() {
        try {
            let time = Math.floor(Date.now() / 1000);
            let res = await Network.get(`${this.baseUrl}/favorite?page=1`, this.getApiHeaders(time));
            if (res.status === 401) return false
            if (res.status >= 500) {
                console.log("服务器临时不可用 (" + res.status + ")，跳过登录验证");
                return true;
            }
            return res.status === 200;
        } catch (e) {
            console.log("登录验证网络错误:", e);
            return true;
        }
    }

    // ---------- 域名刷新 ----------
    async _fetchDomainServers() {
        let domainSecret = "diosfjckwpqpdfjkvnqQjsik"
        for (let serverUrl of JM.domainServerUrls) {
            try {
                let res = await Promise.race([
                    fetch(serverUrl, { headers: this.baseHeaders }),
                    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 8000))
                ])
                if (res && res.status === 200) {
                    let json = JSON.parse(this.convertData(await res.text(), domainSecret))
                    if (json["Server"] && json["Server"].length > 0) {
                        return { servers: json["Server"], source: serverUrl }
                    }
                }
            } catch (error) {
            }
        }
        return { servers: null, source: null }
    }

    async refreshApiDomains(showConfirmDialog) {
        let title = ""
        let message = ""
        let servers = []
        let domains = []
        let fetched = await this._fetchDomainServers()
        if (fetched && fetched.servers) {
            servers = fetched.servers
            title = "更新成功"
            message = "已获取最新域名：\n\n"
        }
        if (servers.length === 0) {
            title = "更新失败"
            message = "使用内置域名：\n\n"
            servers = [...JM.fallbackServers, ...JM.extraServers]
        }
        domains = this._mergeDomainPools(servers)
        for (let i = 0; i < domains.length; i++) {
            message = message + `线路${i + 1}:  ${domains[i]}\n\n`
        }
        if (showConfirmDialog) {
            UI.showDialog(
                title,
                message,
                [
                    {
                        text: "取消",
                        callback: () => { }
                    },
                    {
                        text: "应用",
                        callback: () => {
                            this.overwriteApiDomains(domains)
                            this._shuntMapping = null
                            this._shuntResults = null
                            this.refreshImgUrl(true)
                        }
                    }
                ]
            )
        } else {
            this.overwriteApiDomains(domains)
        }
    }

    async refreshImgUrl(showMessage) {
        let option = parseInt(this.loadSetting('imageStream')) || 1

        if (!showMessage) {
            let cached = this.loadData('imgUrlCache')
            if (cached && cached.ts && (Date.now() - cached.ts) < 6 * 60 * 60 * 1000 && cached.url) {
                this.overwriteImgUrl(cached.url)
                return
            }
        }

        let actualIndex
        if (showMessage) {
            let mapping = await this._buildShuntMapping(true)
            actualIndex = mapping[Math.min(option - 1, mapping.length - 1)]
        } else {
            actualIndex = Math.min(option, 10)
        }

        let res = await this.get(
            `${this.baseUrl}/setting?app_img_shunt=${actualIndex}&express=`
        )
        let setting = JSON.parse(res)
        if (setting["img_host"]) {
            if (showMessage) {
                UI.showMessage(`图片分流 ${option} → 实际线路${actualIndex}:\n${setting["img_host"]}`)
            }
            this.overwriteImgUrl(setting["img_host"])
            this.saveData('imgUrlCache', {
                ts: Date.now(),
                url: setting["img_host"]
            })
        }
    }

    async _buildShuntMapping(forceRefresh = false) {
        const SHUNT_TTL = 12 * 60 * 60 * 1000
        if (!forceRefresh && this._shuntMapping && this._shuntMapping.length > 0) {
            return this._shuntMapping
        }
        if (!forceRefresh) {
            let cached = this.loadData('shuntCache')
            if (cached && typeof cached === 'object') {
                let ttlOk = (cached.ts && (Date.now() - cached.ts) < SHUNT_TTL) || !cached.ts
                if (ttlOk && Array.isArray(cached.mapping) && cached.mapping.length > 0) {
                    this._shuntMapping = cached.mapping
                    this._shuntResults = Array.isArray(cached.results) ? cached.results : null
                    return this._shuntMapping
                }
            }
        }
        const MAX_SHUNTS = 10
        const seenUrls = new Map()
        const uniqueIndices = []

        const results = []
        const overallDeadline = Date.now() + 30000
        for (let i = 1; i <= MAX_SHUNTS; i++) {
            if (Date.now() >= overallDeadline) break
            const r = await this._fetchCdnUrlWithTimeout(i, 3000)
            results.push(r)
            if (r.url && !seenUrls.has(r.url)) {
                seenUrls.set(r.url, r.index)
                uniqueIndices.push(r.index)
            }
            await new Promise(r => setTimeout(r, 100))
        }

        this._shuntMapping = uniqueIndices
        this._shuntResults = results
        this.saveData('shuntCache', {
            ts: Date.now(),
            mapping: uniqueIndices,
            results: results
        })
        return uniqueIndices
    }

    // ---------- 节点 Ping ----------
    async testApiNode(domain) {
        const SETTING_TIMEOUT = 6000
        const PROBE_TIMEOUT = 6000
        let time = Math.floor(Date.now() / 1000)
        let startTime = Date.now()
        try {
            let res = await Promise.race([
                Network.get(`https://${domain}/setting?t=${time}`, this.getApiHeaders(time)),
                new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), SETTING_TIMEOUT))
            ])
            if (res && res.status === 200) {
                let json = JSON.parse(res.body)
                if (json && json.code === 200) {
                    let data = json.data
                    let version = ""
                    let ok = false
                    if (typeof data === 'string' && data.length > 0) {
                        try {
                            let obj = JSON.parse(this.convertData(data, `${time}185Hcomic3PAPP7R`))
                            version = obj["jm3_version"] || obj["version"] || ""
                            ok = true
                        } catch (e) {
                            ok = false
                        }
                    } else if (data && typeof data === 'object') {
                        version = data["jm3_version"] || data["version"] || ""
                        ok = true
                    }
                    if (ok) {
                        return {
                            success: true,
                            latency: Date.now() - startTime,
                            tier: 1,
                            detail: version ? `v${version}` : "OK"
                        }
                    }
                }
            }
        } catch (e) {
        }
        try {
            let res2 = await Promise.race([
                Network.get(`https://${domain}/promote?page=1`, this.getApiHeaders(Math.floor(Date.now() / 1000))),
                new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), PROBE_TIMEOUT))
            ])
            if (res2 && res2.status === 200) {
                return { success: true, latency: Date.now() - startTime, tier: 2, detail: "网关可用" }
            }
            return { success: false, latency: 0, tier: 0, detail: `HTTP ${res2 ? res2.status : "?"}` }
        } catch (e) {
            return { success: false, latency: 0, tier: 0, detail: "连接失败" }
        }
    }

    formatSpeed(speedMBps) {
        if (speedMBps >= 1) {
            return `${speedMBps.toFixed(2)} MB/s`
        }
        return `${(speedMBps * 1024).toFixed(1)} KB/s`
    }

    formatSize(bytes) {
        if (bytes >= 1024 * 1024) {
            return `${(bytes / 1024 / 1024).toFixed(2)} MB`
        }
        return `${(bytes / 1024).toFixed(1)} KB`
    }

    async optimizeNodes() {
        UI.showMessage("正在测试节点延迟...")
        const domains = this._getAllTestDomains()
        const promises = []
        for (let i = 0; i < domains.length; i++) {
            promises.push(this.testApiNode(domains[i]))
        }
        const serverPromise = this.testDomainServers()
        const nodeResults = await Promise.all(promises)
        const serverResults = await serverPromise

        const results = []
        for (let i = 0; i < domains.length; i++) {
            let r = nodeResults[i]
            results.push({
                index: i + 1,
                domain: domains[i],
                latency: r.latency,
                success: r.success,
                tier: r.tier || 0,
                detail: r.detail || ""
            })
        }

        results.sort((a, b) => {
            if (!a.success && !b.success) return 0
            if (!a.success) return 1
            if (!b.success) return -1
            if (a.tier !== b.tier) return a.tier - b.tier
            return a.latency - b.latency
        })

        const okCount = results.filter((r) => r.success).length
        let message = `可用 ${okCount}/${results.length} 条线路:\n\n`
        for (let i = 0; i < results.length; i++) {
            let r = results[i]
            let status = r.success ? `${r.latency}ms` : (r.detail || "连接失败")
            message += `线路${r.index}: ${r.domain}\n延迟: ${status}\n\n`
        }

        message += "域名服务器:\n"
        for (let s of serverResults) {
            message += `${s.ok ? "正常" : "异常"} ${s.host}${s.version ? ` (${s.version})` : ""}\n`
        }

        let best = results[0]
        if (!best.success) {
            message += "\n所有节点均连接失败，请检查网络或稍后重试"
        }

        let buttons = [
            { text: "关闭", callback: () => { } },
            { text: "重新测试", callback: () => setTimeout(() => this.optimizeNodes(), 100) }
        ]
        if (best.success) {
            buttons.splice(1, 0, {
                text: `使用线路${best.index}`,
                callback: () => this._applyApiLine(best.index, best.domain)
            })
        }

        UI.showDialog("节点延迟", message, buttons)
    }

    _applyApiLine(index, domain) {
        try {
            this.saveSetting('apiDomain', String(index))
            this._activeApiIndex = index - 1
            this._shuntMapping = null
            this._shuntResults = null
            UI.showMessage(`已切换到线路${index}: ${domain}`)
        } catch (e) {
            UI.showMessage(`切换失败，请手动在设置中选择线路${index}: ${domain}`)
        }
    }

    async testDomainServers() {
        let domainSecret = "diosfjckwpqpdfjkvnqQjsik"
        const tasks = JM.domainServerUrls.map(async (url) => {
            let host = url.replace(/^https?:\/\//, "").split("/")[0]
            try {
                let res = await Promise.race([
                    fetch(url, { headers: this.baseHeaders }),
                    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 8000))
                ])
                if (!res || res.status !== 200) {
                    return { host: host, ok: false, version: "" }
                }
                let json = JSON.parse(this.convertData(await res.text(), domainSecret))
                let version = (json["Version"] || "").toString()
                let ok = Array.isArray(json["Server"]) && json["Server"].length > 0
                return { host: host, ok: ok, version: version }
            } catch (e) {
                return { host: host, ok: false, version: "" }
            }
        })
        return await Promise.all(tasks)
    }

    // ---------- 图片分流测速 ----------
    async testImageSpeed() {
        const MAX_OPTIONS = 10
        const TEST_IMG_BASE = "/media/photos/209654/"
        const TEST_IMG_NAMES = ["00001.webp", "00002.webp", "00003.webp"]
        const IMG_TIMEOUT_MS = 5000

        UI.showMessage("正在获取分流列表...")

        const mapping = await this._buildShuntMapping(true)
        const optionIndices = mapping.slice(0, MAX_OPTIONS)

        const knownResults = Array.isArray(this._shuntResults) ? this._shuntResults : []
        const fetchTasks = optionIndices.map(idx => {
            let cached = knownResults.find(r => r && r.index === idx && r.url)
            if (cached) return Promise.resolve(cached)
            return this._fetchCdnUrlWithTimeout(idx, 3000)
        })
        const cdnResults = await Promise.all(fetchTasks)

        UI.showMessage("正在测速...")

        const testTasks = cdnResults.map(r => {
            if (!r.url) return Promise.resolve({ speed: 0, size: 0, success: false })
            return this._testSingleDomain(r.url, TEST_IMG_BASE, TEST_IMG_NAMES, IMG_TIMEOUT_MS)
        })
        const testResults = await Promise.all(testTasks)

        const sorted = optionIndices.map((shuntIdx, i) => ({
            option: i + 1,
            shunt: shuntIdx,
            url: cdnResults[i].url || "获取失败",
            speed: cdnResults[i].url ? testResults[i].speed : 0,
            size: cdnResults[i].url ? testResults[i].size : 0,
            success: cdnResults[i].url ? testResults[i].success : false
        }))

        sorted.sort((a, b) => {
            if (!a.success && !b.success) return 0
            if (!a.success) return 1
            if (!b.success) return -1
            return b.speed - a.speed
        })

        let message = "图片分流测速结果:\n\n"
        for (let i = 0; i < sorted.length; i++) {
            const r = sorted[i]
            let status
            if (r.success) {
                status = `${this.formatSpeed(r.speed)}  (${this.formatSize(r.size)})`
            } else {
                status = "连接失败"
            }
            message += `选项${r.option} → 实际线路${r.shunt}\n${r.url}\n速度: ${status}\n\n`
        }

        if (sorted.every(r => !r.success)) {
            message += "所有节点均连接失败，请检查网络后重试"
        }

        UI.showDialog(
            "图片分流测速",
            message,
            [
                { text: "关闭", callback: () => { } },
                { text: "重新测速", callback: () => setTimeout(() => this.testImageSpeed(), 100) }
            ]
        )
    }

    async _fetchCdnUrl(index) {
        try {
            const res = await this.get(`${this.baseUrl}/setting?app_img_shunt=${index}&express=`)
            const setting = JSON.parse(res)
            const url = setting["img_host"] || null
            return { index, url }
        } catch (e) {
            return { index, url: null }
        }
    }

    async _fetchCdnUrlWithTimeout(index, timeoutMs = 3000) {
        try {
            const fetchPromise = this.get(`${this.baseUrl}/setting?app_img_shunt=${index}&express=`)
            const timeoutPromise = new Promise((_, reject) =>
                setTimeout(() => reject(new Error('timeout')), timeoutMs)
            )
            const res = await Promise.race([fetchPromise, timeoutPromise])
            const setting = JSON.parse(res)
            return { index, url: setting["img_host"] || null }
        } catch (e) {
            return { index, url: null }
        }
    }

    async _testSingleDomain(cdnUrl, imgBase, imgNames, timeoutMs) {
        const startTime = Date.now()
        let totalSize = 0
        let anySuccess = false

        const downloads = imgNames.map(imgName =>
            this._downloadImage(`${cdnUrl}${imgBase}${imgName}`, timeoutMs)
        )

        const results = await Promise.all(downloads)

        for (const data of results) {
            if (data !== null) {
                totalSize += data.byteLength
                anySuccess = true
            }
        }

        if (!anySuccess || totalSize === 0) {
            return { speed: 0, size: 0, success: false }
        }

        const elapsed = (Date.now() - startTime) / 1000
        const speedMBps = (totalSize / 1024 / 1024) / elapsed

        return { speed: speedMBps, size: totalSize, success: true }
    }

    async _downloadImage(url, timeoutMs) {
        try {
            const fetchPromise = fetch(url, { headers: this.getImgHeaders() })
            const timeoutPromise = new Promise((_, reject) =>
                setTimeout(() => reject(new Error('timeout')), timeoutMs)
            )
            const res = await Promise.race([fetchPromise, timeoutPromise])
            if (res.status !== 200) return null
            const data = await res.arrayBuffer()
            return data
        } catch (e) {
            return null
        }
    }
    // ---------- 数据转换 ----------
    parseComic(comic) {
        let id = this._normalizeComicId(comic.id)
        if (id == null) id = comic.id.toString()
        let author = comic.author ?? ""
        let title = comic.name ?? ""
        let description = comic.description ?? ""
        let cover = this.getCoverUrl(id)
        let tags = []
        if (comic?.category?.title) {
            tags.push(comic.category.title)
        }
        if (comic?.category_sub?.title) {
            tags.push(comic.category_sub.title)
        }
        return new Comic({
            id: id,
            title: title,
            subtitle: author,
            cover: cover,
            tags: tags,
            description: description
        })
    }

    convertData(input, secret) {
        let key = Convert.encodeUtf8(Convert.hexEncode(Convert.md5(Convert.encodeUtf8(secret))))
        let data = Convert.decodeBase64(input)
        let decrypted = Convert.decryptAesEcb(data, key)
        let res = Convert.decodeUtf8(decrypted)

        let start = res.indexOf('{')
        let arrayStart = res.indexOf('[')
        if (arrayStart !== -1 && (start === -1 || arrayStart < start)) start = arrayStart

        let end = res.lastIndexOf('}')
        let arrayEnd = res.lastIndexOf(']')
        if (arrayEnd !== -1 && (end === -1 || arrayEnd > end)) end = arrayEnd

        if (start === -1 || end === -1 || start >= end) {
            throw new Error("解密失败：服务器返回了非预期的数据格式")
        }
        return res.substring(start, end + 1)
    }

    _cleanError(message) {
        let e = new Error(message)
        e.stack = message
        return e
    }

    // ---------- 核心请求方法 ----------
    async get(url, _isRetry = false, _invalidMsg = '无效数据') {
        let kJmSecret = "185Hcomic3PAPP7R"
        let lastError = null
        const candidates = this._rebuildUrlCandidates(url)
        for (let candidate of candidates) {
            let time = Math.floor(Date.now() / 1000)
            try {
                let res = await Network.get(candidate, this.getApiHeaders(time))
                if (res.status === 401) {
                    let errorMsg
                    try {
                        errorMsg = JSON.parse(res.body).errorMsg
                    } catch (e) {
                        errorMsg = null
                    }
                    if (errorMsg === "請先登入會員") {
                        if (_isRetry) {
                            throw new Error("登录已过期，请重新登录")
                        }
                        if (!this._reloginLock) {
                            this._reloginLock = true
                            throw new Error("Login expired")
                        }
                        for (let i = 0; i < 60; i++) {
                            if (!this._reloginLock) break
                            await new Promise(r => setTimeout(r, 200))
                        }
                        this._reloginLock = false
                        return await this.get(url, true, _invalidMsg)
                    }
                    throw new Error(errorMsg ?? `HTTP ${res.status}`)
                }
                if (res.status >= 500) {
                    lastError = new Error(`服务器临时不可用 (${res.status})，请稍后重试`)
                    continue
                }
                if (res.status !== 200) {
                    throw new Error(`HTTP ${res.status}`)
                }
                this._reloginLock = false
                let json
                try {
                    json = JSON.parse(res.body)
                } catch (e) {
                    throw this._cleanError(`解析服务器响应失败: HTTP ${res.status}`)
                }
                let data = json.data
                if (typeof data !== 'string') {
                    throw this._cleanError(_invalidMsg)
                }
                return this.convertData(data, `${time}${kJmSecret}`)
            } catch (e) {
                if (e.message === "Login expired") throw e
                if (String(e.message).startsWith('HTTP 4')) throw e
                lastError = e
            }
        }
        throw lastError ?? new Error("所有域名均请求失败")
    }

    async post(url, body, _isRetry = false, _allowNonString = false) {
        let kJmSecret = "185Hcomic3PAPP7R"
        let lastError = null
        const candidates = this._rebuildUrlCandidates(url)
        for (let candidate of candidates) {
            let time = Math.floor(Date.now() / 1000)
            try {
                let res = await Network.post(candidate, {
                    ...this.getApiHeaders(time),
                    "Content-Type": "application/x-www-form-urlencoded"
                }, body)
                if (res.status === 401) {
                    let errorMsg
                    try {
                        errorMsg = JSON.parse(res.body).errorMsg
                    } catch (e) {
                        errorMsg = null
                    }
                    if (errorMsg === "請先登入會員") {
                        if (_isRetry) {
                            throw new Error("登录已过期，请重新登录")
                        }
                        if (!this._reloginLock) {
                            this._reloginLock = true
                            throw new Error("Login expired")
                        }
                        for (let i = 0; i < 60; i++) {
                            if (!this._reloginLock) break
                            await new Promise(r => setTimeout(r, 200))
                        }
                        this._reloginLock = false
                        return await this.post(url, body, true, _allowNonString)
                    }
                    throw new Error(errorMsg ?? `HTTP ${res.status}`)
                }
                if (res.status >= 500) {
                    lastError = new Error(`服务器临时不可用 (${res.status})，请稍后重试`)
                    continue
                }
                if (res.status !== 200) {
                    throw new Error(`HTTP ${res.status}`)
                }
                this._reloginLock = false
                let json = JSON.parse(res.body)
                let data = json.data
                if (typeof data !== 'string') {
                    if (_allowNonString) {
                        return JSON.stringify(data)
                    }
                    throw new Error('无效数据')
                }
                return this.convertData(data, `${time}${kJmSecret}`)
            } catch (e) {
                if (e.message === "Login expired") throw e
                if (String(e.message).startsWith('HTTP 4')) throw e
                lastError = e
            }
        }
        throw lastError ?? new Error("所有域名均请求失败")
    }

    // ---------- 签到 ----------
    async dailyCheckIn(isTask = false) {
        if (this.dailyCheckInInProgress) return
        this.dailyCheckInInProgress = true
        try {
            const lastCheckInDate = this.loadData("lastCheckInDate")
            const now = new Date()
            const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
            if (lastCheckInDate && lastCheckInDate === today) {
                if (!isTask) UI.showMessage("今日已签到")
                return
            }
            if (!this.loadData("uid")) {
                if (isTask) return
                UI.showMessage("登录已过期，正在重新登录...")
                return
            }
            const uid = this.loadData("uid")
            const checkRecordRes = await this.get(`${this.baseUrl}/daily?user_id=${uid}`)
            const checkRecord = JSON.parse(checkRecordRes)
            if (!('daily_id' in checkRecord)) {
                UI.showMessage("签到失败：无法获取签到标识")
                return
            }
            const daily_id = checkRecord.daily_id
            const checkResultRes = await this.post(`${this.baseUrl}/daily_chk`, `user_id=${uid}&daily_id=${daily_id}`, false, true)
            const checkResult = JSON.parse(checkResultRes)
            const msg = Array.isArray(checkResult) ? "签到成功" : (checkResult.msg || null)
            if (!msg) {
                UI.showMessage("签到失败：服务器返回异常")
                return
            }
            UI.showMessage(msg)
            this.saveData("lastCheckInDate", today)
        } catch (e) {
            if (!isTask) UI.showMessage("签到失败: " + (e.message || "未知错误"))
        } finally {
            this.dailyCheckInInProgress = false
        }
    }

    // ---------- 账号管理 ----------
    account = {
        login: async (account, pwd) => {
            let time = Math.floor(Date.now() / 1000);
            let res = await this.post(
                `${this.baseUrl}/login`,
                `username=${encodeURIComponent(account)}&password=${encodeURIComponent(pwd)}`
            );
            let json = JSON.parse(res);
            if (json.uid) {
                this.saveData("uid", json.uid);
                return "ok";
            }
            throw new Error("登录失败，未返回 uid");
        },

        logout: () => {
            for (let domain of JM.apiDomains) {
                Network.deleteCookies(`https://${domain}`)
            }
            this.saveData("uid", null);
        },

        registerWebsite: null
    }

    // ---------- 探索 ----------
    explore = [
        {
            title: "禁漫天堂X",
            type: "multiPartPage",

            load: async (page) => {
                let res = await this.get(`${this.baseUrl}/promote?page=0`)
                let result = []

                for (let e of JSON.parse(res)) {
                    let title = e["title"]
                    let type = e.type
                    let id = e.id.toString()
                    if (type === 'category_id') {
                        id = e.slug
                    }
                    if (['library', 'novels'].includes(type)) {
                        continue
                    }
                    let comics = e.content.map((e) => this.parseComic(e))
                    let viewMore
                    if (type === 'category_id') {
                        viewMore = { page: "category", attributes: { category: title, param: id } }
                    } else {
                        viewMore = { page: "search", attributes: { text: title } }
                    }
                    result.push({
                        title: e.title,
                        comics: comics,
                        viewMore: viewMore
                    })
                }

                return result
            },
        }
    ]

    // ---------- 分类 ----------
    category = {
        title: "禁漫天堂X",
        parts: [
            {
                name: "每周必看",
                type: "fixed",
                categories: ["每周必看"],
                itemType: "category",
            },
            {
                name: "成人A漫",
                type: "fixed",
                categories: ["最新A漫", "同人", "單本", "短篇", "其他類", "韓漫", "美漫", "Cosplay", "3D", "禁漫漢化組"],
                itemType: "category",
                categoryParams: [
                    "0",
                    "doujin",
                    "single",
                    "short",
                    "another",
                    "hanman",
                    "meiman",
                    "another_cosplay",
                    "3D",
                    "禁漫漢化組"
                ],
            },
            {
                name: "主題A漫",
                type: "fixed",
                categories: [
                    '無修正', '劇情向', '青年漫', '校服', '純愛', '人妻', '教師', '百合',
                    'Yaoi', '性轉', 'NTR', '女裝', '癡女', '全彩', '女性向', '完結', '禁漫漢化組'
                ],
                itemType: "search",
            },
            {
                name: "角色扮演",
                type: "fixed",
                categories: [
                    '御姐', '熟女', '巨乳', '貧乳', '女性支配', '教師', '女僕', '護士',
                    '泳裝', '眼鏡', '连裤袜', '其他制服', '兔女郎'
                ],
                itemType: "search",
            },
            {
                name: "特殊PLAY",
                type: "fixed",
                categories: [
                    '群交', '足交', '束縛', '肛交', '阿黑顏', '藥物', '扶他', '調教',
                    '野外露出', '催眠', '自慰', '觸手', '獸交', '亞人', '怪物女孩', '皮物', 'ryona', '騎大車'
                ],
                itemType: "search",
            },
            {
                name: "其他标签",
                type: "fixed",
                categories: ['CG', '重口', '獵奇', '非H', '血腥暴力', '站長推薦'],
                itemType: "search",
            },
        ],
        enableRankingPage: true,
    }

    categoryComics = {
        load: async (category, param, options, page) => {
            if (category !== "每週必看") {
                param ??= category
                param = encodeURIComponent(param)
                let sortOption = options[0] ?? "mr"
                let res = await this.get(`${this.baseUrl}/categories/filter?o=${sortOption}&c=${param}&page=${page}`)
                let data = JSON.parse(res)
                let total = data.total
                let maxPage = Math.ceil(total / 80)
                let comics = data.content.map((e) => this.parseComic(e))
                return {
                    comics: comics,
                    maxPage: maxPage
                }
            } else {
                let weekId = options[0] ?? ""
                let weekType = options[1] ?? "manga"
                let res = await this.get(`${this.baseUrl}/week/filter?id=${weekId}&type=${weekType}&page=0`)
                let data = JSON.parse(res)
                let comics = data.list.map((e) => this.parseComic(e))
                return {
                    comics: comics,
                    maxPage: 1
                }
            }
        },
        optionLoader: async (category, param) => {
            if (category !== "每週必看") {
                return [
                    {
                        label: "排序",
                        options: [
                            "mr-最新",
                            "mv-總排行",
                            "mv_m-月排行",
                            "mv_w-周排行",
                            "mv_t-日排行",
                            "mp-最多圖片",
                            "tf-最多喜欢",
                        ],
                    }
                ]
            } else {
                let res = await this.get(`${this.baseUrl}/week`)
                let data = JSON.parse(res)
                let options = []
                for (let e of data["categories"]) {
                    options.push(`${e["id"]}-${e["time"]}`)
                }
                return [
                    {
                        label: "時間",
                        options: options,
                    },
                    {
                        label: "類型",
                        options: [
                            "manga-日漫",
                            "hanman-韓漫",
                            "another-其他",
                        ]
                    }
                ]
            }
        },
        ranking: {
            options: [
                "mv-總排行",
                "mv_m-月排行",
                "mv_w-周排行",
                "mv_t-日排行",
            ],
            load: async (option, page) => {
                return this.categoryComics.load("总排行", "0", [option], page)
            }
        }
    }

    // ---------- 搜索 ----------
    search = {
        load: async (keyword, options, page) => {
            keyword = keyword.trim()
            keyword = encodeURIComponent(keyword)
            keyword = keyword.replace(/%20/g, '+')
            let sortOption = options[0] ?? "mr"
            let url = `${this.baseUrl}/search?search_query=${keyword}&o=${sortOption}`
            if (page > 1) {
                url += `&page=${page}`
            }
            let res = await this.get(url)
            let data = JSON.parse(res)
            let total = data.total
            let maxPage = Math.ceil(total / 80)
            let comics = data.content.map((e) => this.parseComic(e))
            return {
                comics: comics,
                maxPage: maxPage
            }
        },

        optionList: [
            {
                type: "select",
                options: [
                    "mr-最新",
                    "mv-總排行",
                    "mv_m-月排行",
                    "mv_w-周排行",
                    "mv_t-日排行",
                    "mp-最多圖片",
                    "tf-最多喜欢",
                ],
                label: "排序",
            }
        ],
    }

    // ---------- 网络收藏 ----------
    favorites = {
        multiFolder: true,
        singleFolderForSingleComic: true,

        addOrDelFavorite: async (comicId, folderId, isAdding) => {
            const cid = this._normalizeComicId(comicId)
            if (cid == null || !/^\d{5,}$/.test(cid)) {
                console.log(`忽略无效漫画ID: ${comicId}`)
                return
            }
            if (isAdding) {
                await this.post(`${this.baseUrl}/favorite`, `aid=${cid}`)
                await this.post(`${this.baseUrl}/favorite_folder`, `type=move&folder_id=${folderId}&aid=${cid}`)
            } else {
                await this.post(`${this.baseUrl}/favorite`, `aid=${cid}`)
            }
        },

        loadFolders: async (comicId) => {
            const FOLDER_CACHE_TTL = 5 * 60 * 1000
            let cachedFolders = null
            let cachedFavoriteMap = {}

            if (this._folderCache && this._folderCache.ts && (Date.now() - this._folderCache.ts) < FOLDER_CACHE_TTL) {
                cachedFolders = this._folderCache.folders
                cachedFavoriteMap = this._folderCache.favoriteMap || {}
            }

            let folders = cachedFolders
            let favoriteMap = cachedFavoriteMap

            let fetchPromise = null
            if (!folders) {
                fetchPromise = (async () => {
                    try {
                        let res = await this.get(`${this.baseUrl}/favorite`)
                        let json = JSON.parse(res)
                        let f = { "0": this.translate("All") }
                        for (let e of json.folder_list) {
                            f[e.FID.toString()] = e.name
                        }
                        return { folders: f, folderList: json.folder_list }
                    } catch (e) {
                        if (e && e.message === "Login expired") {
                            throw e
                        }
                        console.log("加载收藏夹失败:", e)
                        return null
                    }
                })()
            }

            let favorited = []
            if (comicId && folders) {
                if (cachedFavoriteMap[comicId] !== undefined) {
                    favorited = cachedFavoriteMap[comicId]
                }
            }

            if (fetchPromise) {
                let result = await fetchPromise
                if (result) {
                    folders = result.folders
                    this._folderCache = {
                        ts: Date.now(),
                        folders: folders,
                        favoriteMap: cachedFavoriteMap
                    }
                    if (comicId) {
                        let folderIds = ["0"]
                        for (let e of result.folderList) {
                            folderIds.push(e.FID.toString())
                        }
                        try {
                            favorited = await this._findComicFavoriteFolders(comicId, folderIds)
                        } catch (e) {
                            console.log("查询漫画收藏状态失败:", e)
                            favorited = []
                        }
                        this._folderCache.favoriteMap[comicId] = favorited
                    }
                } else if (!folders) {
                    folders = { "0": this.translate("All") }
                    favorited = []
                }
            }

            return {
                folders: folders || { "0": this.translate("All") },
                favorited: favorited
            }
        },

        addFolder: async (name) => {
            await this.post(`${this.baseUrl}/favorite_folder`, `type=add&folder_name=${encodeURIComponent(name)}`)
        },

        deleteFolder: async (folderId) => {
            await this.post(`${this.baseUrl}/favorite_folder`, `type=del&folder_id=${folderId}`)
        },

        loadComics: async (page, folder) => {
            let order = this.loadSetting('favoriteOrder')
            let res = await this.get(`${this.baseUrl}/favorite?folder_id=${folder}&page=${page}&o=${order}`)
            let json = JSON.parse(res)
            let total = Number(json.total ?? json.count ?? 0) || 0
            let perPage = 20
            let maxPage = Math.max(1, Math.ceil(total / perPage))
            let comics = json.list.map((e) => this.parseComic(e))
            return {
                comics: comics,
                maxPage: maxPage
            }
        },
    }

    async _findComicFavoriteFolders(comicId, folderIds) {
        if (!comicId) return []
        let target = this._normalizeComicId(comicId)
        if (!/^\d{5,}$/.test(target)) return []
        let found = []
        let results = await Promise.all(folderIds.map(async (folderId) => {
            try {
                let order = this.loadSetting('favoriteOrder')
                let page = 1
                while (true) {
                    let res = await this.get(`${this.baseUrl}/favorite?folder_id=${folderId}&page=${page}&o=${order}`)
                    let json = JSON.parse(res)
                    if (json.list && json.list.some((e) => String(e.id) === target)) {
                        return folderId
                    }
                    let maxPage = Math.ceil((json.total || 0) / 20)
                    if (page >= maxPage || !json.list || json.list.length === 0) {
                        return null
                    }
                    page++
                }
            } catch (e) {
                console.log(`查询收藏夹 ${folderId} 失败:`, e)
                return null
            }
        }))
        for (let r of results) {
            if (r != null && !found.includes(r)) {
                found.push(r)
            }
        }
        return found
    }

    // ---------- 漫画详情 ----------
    comic = {
        loadInfo: async (id) => {
            this._userActive = true;
            id = this._normalizeComicId(id)
            let res
            try {
                res = await this.get(`${this.baseUrl}/album?id=${id}`)
            } catch (e) {
                if (e.message === '无效数据') {
                    throw this._cleanError("不存在的漫画码")
                }
                if (e.message === '解密失败：服务器返回了非预期的数据格式') {
                    throw this._cleanError("获取漫画详情失败，该漫画可能被服务器限制或下架")
                }
                throw e
            }
            let data
            try {
                data = JSON.parse(res)
            } catch (e) {
                console.log(`[JM] 漫画 ${id} 详情解析失败，原始文本:`, String(res).substring(0, 100))
                throw this._cleanError("获取漫画详情失败，该漫画可能被服务器限制或下架")
            }
            let author = data.author ?? []
            let works = data.works ?? []
            let actors = data.actors ?? []
            let series = (data.series ?? []).sort((a, b) => a.sort - b.sort)
            let chapters = {}
            for (let e of series) {
                let title = e.name ?? ''
                title = title.trim()
                if (title.length === 0) {
                    title = `第${e["sort"]}话`
                }
                chapters[`ep_${e.id}`] = title
            }
            if (Object.keys(chapters).length === 0) {
                chapters[`ep_${id}`] = '第1话'
            }
            let tags = data.tags ?? []
            let related = (data["related_list"] ?? []).map((e) => new Comic({
                id: e.id.toString(),
                title: e.name ?? "",
                subtitle: e.author ?? "",
                cover: this.getCoverUrl(e.id),
                description: e.description ?? ""
            }))
            let updateDate = "";
            if (data["addtime"]) {
                let date = new Date(data["addtime"] * 1000)
                let yyyy = date.getFullYear();
                let mm = String(date.getMonth() + 1).padStart(2, '0');
                let dd = String(date.getDate()).padStart(2, '0');
                updateDate = `${yyyy}-${mm}-${dd}`;
            }

            return new ComicDetails({
                id: id,
                title: data.name ?? "",
                cover: this.getCoverUrl(id),
                description: data.description ?? "",
                likesCount: data.likes != null ? Number(data.likes) : 0,
                chapters: chapters,
                tags: {
                    "Author": author,
                    "Tag": tags,
                    "Work": works,
                    "Actor": actors,
                    "View": data.total_views ? [data.total_views] : [],
                },
                recommend: related,
                isFavorite: data.is_favorite ?? false,
                isLiked: data.liked ?? false,
                updateTime: updateDate,
            })
        },
        loadEp: async (comicId, epId) => {
            let realEpId = epId ? (epId.startsWith('ep_') ? epId.slice(3) : epId) : comicId;
            let res = await this.get(`${this.baseUrl}/chapter?id=${realEpId}`);
            let data = JSON.parse(res)
            let images = (data.images ?? []).map((e) => this.getImageUrl(realEpId, e))
            return {
                images: images
            }
        },
        onImageLoad: (url, comicId, epId) => {
            epId = epId.startsWith('ep_') ? epId.slice(3) : epId;
            const scrambleId = 220980;
            let pictureName = "";
            for (let i = url.length - 1; i >= 0; i--) {
                if (url[i] === "/") {
                    pictureName = url.substring(i + 1, url.length - 5);
                    break;
                }
            }
            epId = Number(epId);
            let num = 0;
            if (epId < scrambleId) {
                num = 0;
            } else if (epId < 268850) {
                num = 10;
            } else if (epId > 421925) {
                let str = epId.toString() + pictureName;
                let bytes = Convert.encodeUtf8(str);
                let hash = Convert.md5(bytes);
                let hashStr = Convert.hexEncode(hash);
                let charCode = hashStr.charCodeAt(hashStr.length - 1);
                let remainder = charCode % 8;
                num = remainder * 2 + 2;
            } else {
                let str = epId.toString() + pictureName;
                let bytes = Convert.encodeUtf8(str);
                let hash = Convert.md5(bytes);
                let hashStr = Convert.hexEncode(hash);
                let charCode = hashStr.charCodeAt(hashStr.length - 1);
                let remainder = charCode % 10;
                num = remainder * 2 + 2;
            }
            if (num <= 1) {
                return {
                    headers: this.getImgHeaders(),
                    onLoadFailed: this.comic._makeImageRetry(url),
                };
            }
            return {
                headers: this.getImgHeaders(),
                modifyImage: url.endsWith(".gif")
                    ? null
                    : `
                    let modifyImage = (image) => {
                        const num = ${num}
                        let blockSize = Math.floor(image.height / num)
                        let remainder = image.height % num
                        let blocks = []
                        for(let i = 0; i < num; i++) {
                            let start = i * blockSize
                            let end = start + blockSize + (i !== num - 1 ? 0 : remainder)
                            blocks.push({
                                start: start,
                                end: end
                            })
                        }
                        let res = Image.empty(image.width, image.height)
                        let y = 0
                        for(let i = blocks.length - 1; i >= 0; i--) {
                            let block = blocks[i]
                            let currentHeight = block.end - block.start
                            res.fillImageRangeAt(0, y, image, 0, block.start, image.width, currentHeight)
                            y += currentHeight
                        }
                        return res
                    }
                `,
                onLoadFailed: this.comic._makeImageRetry(url),
            };
        },
        _makeImageRetry: (url) => {
            let tried = 0;
            return () => {
                const fallbacks = JM.fallbackImageUrls.filter((u) => !url.startsWith(u));
                if (tried >= fallbacks.length) return null;
                const newUrl = url.replace(/https:\/\/[^/]+/, fallbacks[tried]);
                tried++;
                return { url: newUrl, headers: this.getImgHeaders() };
            };
        },
        onThumbnailLoad: (url) => {
            return {
                headers: this.getImgHeaders()
            }
        },
        likeComic: async (id, isLike) => {
            let res = await this.post(`${this.baseUrl}/like`, `id=${id}`)
            let json = JSON.parse(res)
            if (json.code !== 200 || json.status === 'error') {
                throw new Error(json.msg ?? '点赞/取消点赞失败')
            }
            return "ok"
        },
        loadComments: async (comicId, subId, page, replyTo) => {
            comicId = this._normalizeComicId(comicId)
            let url = `${this.baseUrl}/forum?mode=manhua&aid=${comicId}&page=${page}`
            if (replyTo) {
                url += `&comment_id=${replyTo}`
            }
            let res = await this.get(url)
            let json = JSON.parse(res)
            const pageSize = 6
            return {
                comments: json.list.map((e) => new Comment({
                    id: e.CID?.toString(),
                    avatar: this.getAvatarUrl(e.photo),
                    userName: e.username,
                    time: e.addtime,
                    content: this._sanitizeHtml(e.content),
                    isLiked: e.is_liked ?? false,
                    replyTo: replyTo || undefined,
                })),
                maxPage: Math.floor(json.total / pageSize) + 1
            }
        },
        sendComment: async (comicId, subId, content, replyTo) => {
            comicId = this._normalizeComicId(comicId)
            let params = `video_id=${comicId}&comment=${encodeURIComponent(content)}&status=true`
            if (replyTo) {
                params += `&comment_id=${replyTo}&is_reply=1&forum_subject=1`
            }
            let res = await this.post(`${this.baseUrl}/comment`, params)
            let json = JSON.parse(res)
            if (json.status === "fail") {
                throw new Error(json.msg ?? '评论失败')
            }
            return "ok"
        },
        loadChapterComments: async (comicId, epId, page, replyTo) => {
            epId = this._normalizeComicId(epId)
            let url = `${this.baseUrl}/forum?mode=manhua&aid=${epId}&page=${page}`
            if (replyTo) {
                url += `&comment_id=${replyTo}`
            }
            let res = await this.get(url)
            let json = JSON.parse(res)
            const pageSize = 6
            return {
                comments: json.list.map((e) => new Comment({
                    id: e.CID?.toString(),
                    avatar: this.getAvatarUrl(e.photo),
                    userName: e.username,
                    time: e.addtime,
                    content: this._sanitizeHtml(e.content),
                    isLiked: e.is_liked ?? false,
                    replyTo: replyTo || undefined,
                })),
                maxPage: Math.floor(json.total / pageSize) + 1
            }
        },
        sendChapterComment: async (comicId, epId, content, replyTo) => {
            epId = this._normalizeComicId(epId)
            let params = `video_id=${epId}&comment=${encodeURIComponent(content)}&status=true`
            if (replyTo) {
                params += `&comment_id=${replyTo}&is_reply=1&forum_subject=1`
            }
            let res = await this.post(`${this.baseUrl}/comment`, params)
            let json = JSON.parse(res)
            if (json.status === "fail") {
                throw new Error(json.msg ?? '无法发送评论')
            }
            return "ok"
        },
        idMatch: "^(?:[Jj][Mm])?\\d{5,}$|[:：](?=(?:[^0-9]*\\d){5})[\\s\\S]{0,60}$|^(?!.*[:：])(?=[^0-9]*\\d)[\\u4e00-\\u9fa5\\d]{3,30}$",
        enableTagsTranslate: true,
        onClickTag: (namespace, tag) => {
            return { page: "search", attributes: { text: tag } }
        },
    }

    // ---------- 设置 ----------
    settings = {
        refreshDomains: {
            title: "Refresh Domain List",
            type: "callback",
            buttonText: "Refresh",
            callback: () => this.refreshApiDomains(true)
        },
        refreshDomainsOnStart: {
            title: "Refresh Domain List on Startup",
            type: "switch",
            default: true,
        },
        apiDomain: {
            title: "Api Domain",
            type: "select",
            options: [
                { value: '1', text: '线路 1' },
                { value: '2', text: '线路 2' },
                { value: '3', text: '线路 3' },
                { value: '4', text: '线路 4' },
                { value: '5', text: '线路 5' },
                { value: '6', text: '线路 6' },
                { value: '7', text: '线路 7' },
                { value: '8', text: '线路 8' },
                { value: '9', text: '线路 9' },
                { value: '10', text: '线路 10' },
                { value: '11', text: '线路 11' },
            ],
            default: "3",
        },
        imageStream: {
            title: "Image Stream",
            type: "select",
            options: [
                { value: '1', text: '线路 1' },
                { value: '2', text: '线路 2' },
                { value: '3', text: '线路 3' },
                { value: '4', text: '线路 4' },
                { value: '5', text: '线路 5' },
                { value: '6', text: '线路 6' },
                { value: '7', text: '线路 7' },
                { value: '8', text: '线路 8' },
                { value: '9', text: '线路 9' },
                { value: '10', text: '线路 10' },
            ],
            default: "1",
        },
        optimizeNodes: {
            title: "节点优选",
            type: "callback",
            buttonText: "开始测速",
            callback: () => this.optimizeNodes()
        },
        imageSpeedTest: {
            title: "图片分流测速",
            type: "callback",
            buttonText: "开始测速",
            callback: () => this.testImageSpeed()
        },
        dailyCheckInTask: {
            title: "每日自动签到",
            type: "switch",
            default: true
        },
        dailyCheckIn: {
            title: "手动签到",
            type: "callback",
            buttonText: "签到",
            callback: () => this.dailyCheckIn().catch(() => {})
        },
        favoriteOrder: {
            title: "Favorite Order",
            type: "select",
            options: [
                { value: "mr", text: "最新" },
                { value: "mv", text: "总排行" },
                { value: "mv_m", text: "月排行" },
                { value: "mv_w", text: "周排行" },
                { value: "mv_t", text: "日排行" },
                { value: "mp", text: "最多图片" },
                { value: "tf", text: "最多喜欢" },
            ],
            default: "mr",
        },
    }

    // ---------- 翻译 ----------
    translation = {
        'zh_CN': {
            'Refresh Domain List': '刷新域名列表',
            'Refresh': '刷新',
            'Refresh Domain List on Startup': '启动时刷新域名列表',
            'Api Domain': 'Api域名',
            'Image Stream': '图片分流',
            'Daily Check-in Task': '每日自动签到',
            'Manual Check-In': '手动签到',
            'Check-In': '签到',
            'Add Time': '添加时间',
            'Update Time': '更新时间',
            'All': '全部',
            'Author': '作者',
            'Tag': '标签',
            'Work': '作品',
            'Actor': '角色',
            'View': '浏览量',
            'Optimize Nodes': '节点优选',
            'Image Speed Test': '图片分流测速',
            'Start Test': '开始测速',
            'Favorite Order': '收藏排序',
        },
        'zh_TW': {
            'Refresh Domain List': '刷新域名列表',
            'Refresh': '刷新',
            'Refresh Domain List on Startup': '啟動時刷新域名列表',
            'Api Domain': 'Api域名',
            'Image Stream': '圖片分流',
            'Daily Check-in Task': '每日自動簽到',
            'Manual Check-In': '手動簽到',
            'Check-In': '簽到',
            'Add Time': '添加時間',
            'Update Time': '更新時間',
            'All': '全部',
            'Author': '作者',
            'Tag': '標籤',
            'Work': '作品',
            'Actor': '角色',
            'View': '瀏覽量',
            'Optimize Nodes': '节点优选',
            'Image Speed Test': '圖片分流測速',
            'Start Test': '開始測速',
            'Favorite Order': '收藏排序',
        }
    }
}