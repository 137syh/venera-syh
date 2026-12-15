class BLMH extends ComicSource {
    name = "B里漫画"
    key = "blmh3"
    version = "1.0.0"
    minAppVersion = "1.0.0"
    url = "https://137syh.github.io/venera-syh/blmh3.js"

    static baseUrl = "https://www.blmh3.cc/888/"
    static ua = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36"

    get baseUrl() {
        return BLMH.baseUrl
    }

    get webHeaders() {
        return {
            "User-Agent": BLMH.ua,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
            "Referer": this.baseUrl,
        }
    }

    get imageHeaders() {
        return {
            "User-Agent": BLMH.ua,
            "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
            "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
            "Referer": this.baseUrl,
        }
    }

    _text(el) {
        if (!el) return ""
        return String(el.text == null ? "" : el.text).replace(/\s+/g, " ").trim()
    }

    _cleanUrl(url) {
        let s = String(url == null ? "" : url).trim()
        s = s.replace(/&amp;/gi, "&")
            .replace(/&#0*38;/g, "&")
            .replace(/&#x0*26;/gi, "&")
        s = s.replace(/^['"]|['"]$/g, "")
        return s.trim()
    }

    _absUrl(url) {
        let u = this._cleanUrl(url)
        if (!u) return ""
        if (/^https?:\/\//i.test(u)) return u
        if (u.indexOf("//") === 0) return "https:" + u
        let originMatch = this.baseUrl.match(/^https?:\/\/[^\/]+/i)
        let origin = originMatch ? originMatch[0] : ""
        if (u.charAt(0) === "/") return origin + u
        return this.baseUrl + u.replace(/^\.?\//, "")
    }

    _origin() {
        let m = this.baseUrl.match(/^https?:\/\/[^\/]+/i)
        return m ? m[0] : ""
    }

    _toOriginImageUrl(url) {
        let u = this._cleanUrl(url)
        if (!u) return ""
        let m = u.match(/^https?:\/\/[^\/]+\/(888\/wp-content\/uploads\/.+)$/i)
        if (m) return this._origin() + "/" + m[1]
        let m2 = u.match(/^https?:\/\/[^\/]+\/(wp-content\/uploads\/.+)$/i)
        if (m2) return this.baseUrl + m2[1]
        return u
    }

    _imageFallbacks(url) {
        let u = this._cleanUrl(url)
        let m = u.match(/^https?:\/\/[^\/]+\/(888\/wp-content\/uploads\/.+)$/i)
        if (!m) return []
        let path = m[1]
        let hosts = [
            this._origin() + "/",
            "https://www.blmh6.cc/",
            "https://bunny-wp-pullzone-psgwn9tmvq.b-cdn.net/",
        ]
        let result = []
        for (let i = 0; i < hosts.length; i++) {
            let candidate = hosts[i] + path
            if (candidate !== u && result.indexOf(candidate) === -1) result.push(candidate)
        }
        return result
    }

    _makeImageRetry(url) {
        let fallbacks = this._imageFallbacks(url)
        let tried = 0
        let retry = () => {
            if (tried >= fallbacks.length) return null
            let next = fallbacks[tried++]
            return {
                url: next,
                headers: this.imageHeaders,
                onLoadFailed: retry,
            }
        }
        return retry
    }

    _imageUrl(img) {
        if (!img) return ""
        let attrs = img.attributes || {}
        let names = ["data-src", "data-original", "data-lazy-src", "src"]
        for (let i = 0; i < names.length; i++) {
            let raw = attrs[names[i]]
            if (!raw) continue
            raw = this._cleanUrl(raw)
            if (!raw || /^data:/i.test(raw)) continue
            let url = this._absUrl(raw)
            if (/^https?:\/\//i.test(url)) return this._toOriginImageUrl(url)
        }
        let srcset = attrs["srcset"] || attrs["data-srcset"] || ""
        if (srcset) {
            let first = String(srcset).split(",")[0].trim().split(/\s+/)[0]
            if (first && !/^data:/i.test(first)) {
                let url = this._absUrl(first)
                if (/^https?:\/\//i.test(url)) return this._toOriginImageUrl(url)
            }
        }
        return ""
    }

    async _get(url) {
        let res = await Network.get(url, this.webHeaders)
        if (!res) throw new Error("网络请求失败")
        if (Number(res.status) !== 200) {
            throw new Error(`请求失败：HTTP ${res.status}`)
        }
        return String(res.body == null ? "" : res.body)
    }

    _extractSeriesKey(input) {
        let s = this._cleanUrl(input)
        let m = s.match(/[?&]zcv_series_key=([a-fA-F0-9]{32})/)
        if (m) return m[1].toLowerCase()
        if (/^[a-fA-F0-9]{32}$/.test(s)) return s.toLowerCase()
        return null
    }

    _parseComicCard(card) {
        if (!card) return null
        let coverLink = card.querySelector("a.zcr-card-cover") || card.querySelector("h2 a")
        if (!coverLink) return null
        let href = this._cleanUrl((coverLink.attributes || {})["href"] || "")
        let key = this._extractSeriesKey(href)
        if (!key) {
            let postMatch = href.match(/[?&]p=(\d+)/)
            if (postMatch) key = "p_" + postMatch[1]
        }
        if (!key) return null

        let img = coverLink.querySelector("img") || card.querySelector("img")
        let cover = this._imageUrl(img)
        let titleEl = card.querySelector("h2 a") || card.querySelector("h2") || coverLink
        let title = this._text(titleEl)
        if (!title && img) title = this._cleanUrl((img.attributes || {})["alt"] || "")
        if (!title) title = key

        let badge = this._text(card.querySelector(".zcr-card-badge"))
        let metaEls = card.querySelectorAll(".zcr-card-meta span")
        let meta = []
        for (let i = 0; i < metaEls.length; i++) {
            let t = this._text(metaEls[i])
            if (t) meta.push(t)
        }
        let catEls = card.querySelectorAll(".zcr-card-cats a")
        let cats = []
        for (let i = 0; i < catEls.length; i++) {
            let t = this._text(catEls[i])
            if (t) cats.push(t)
        }
        let subtitleParts = []
        if (badge) subtitleParts.push(badge)
        if (meta.length > 0) subtitleParts.push(meta[0])
        let subtitle = subtitleParts.join(" · ")

        return new Comic({
            id: key,
            title: title,
            subtitle: subtitle,
            cover: cover,
            tags: cats,
            description: cats.join(" / ") || subtitle,
        })
    }

    _parseMaxPage(doc) {
        let max = 1
        let nodes = doc.querySelectorAll(".zcr-pagination .page-numbers")
        for (let i = 0; i < nodes.length; i++) {
            let t = this._text(nodes[i])
            if (/^\d+$/.test(t)) {
                let n = parseInt(t, 10)
                if (n > max) max = n
            }
            let href = this._cleanUrl((nodes[i].attributes || {})["href"] || "")
            let m = href.match(/[?&]paged=(\d+)/)
            if (m) {
                let n = parseInt(m[1], 10)
                if (n > max) max = n
            }
        }
        return max
    }

    _parseComicList(html) {
        let doc = new HtmlDocument(html)
        let cards = doc.querySelectorAll("article.zcr-card.zcr-comic-card")
        let comics = []
        let seen = {}
        for (let i = 0; i < cards.length; i++) {
            let c = this._parseComicCard(cards[i])
            if (c && !seen[c.id]) {
                seen[c.id] = true
                comics.push(c)
            }
        }
        return {
            comics: comics,
            maxPage: this._parseMaxPage(doc),
        }
    }

    init() { }

    account = {
        login: async (account, pwd) => {
            let loginUrl = `${this.baseUrl}?zcv_auth=login&redirect_to=${encodeURIComponent(this.baseUrl + "?zcv_auth=account")}`
            let html = await this._get(loginUrl)
            let doc = new HtmlDocument(html)
            let form = doc.querySelector("form.zcr-auth-form")
            if (!form) {
                if (html.indexOf("退出") !== -1 || html.indexOf("用户中心") !== -1) return "ok"
                throw new Error("未找到登录表单")
            }
            let inputs = form.querySelectorAll("input")
            let parts = []
            for (let i = 0; i < inputs.length; i++) {
                let attrs = inputs[i].attributes || {}
                let name = attrs["name"]
                if (!name) continue
                let type = String(attrs["type"] || "text").toLowerCase()
                if (type === "checkbox" || type === "submit" || type === "button") continue
                if (name === "log" || name === "pwd") continue
                parts.push(`${encodeURIComponent(name)}=${encodeURIComponent(attrs["value"] || "")}`)
            }
            parts.push(`log=${encodeURIComponent(account)}`)
            parts.push(`pwd=${encodeURIComponent(pwd)}`)
            parts.push("rememberme=1")

            let res = await Network.post(loginUrl, {
                ...this.webHeaders,
                "Content-Type": "application/x-www-form-urlencoded",
                "Origin": this._origin(),
                "Referer": loginUrl,
            }, parts.join("&"))
            if (!res) throw new Error("登录失败：网络无响应")

            let bodyText = String(res.body == null ? "" : res.body)
            let logged = false
            try {
                let cookies = Network.getCookies(this.baseUrl) || []
                for (let i = 0; i < cookies.length; i++) {
                    if (String(cookies[i].name || "").indexOf("wordpress_logged_in") === 0) {
                        logged = true
                        break
                    }
                }
            } catch (e) { }
            if (!logged && Number(res.status) === 200 && bodyText.indexOf("zcv_auth_action") === -1 &&
                (bodyText.indexOf("退出") !== -1 || bodyText.indexOf("用户中心") !== -1)) {
                logged = true
            }
            if (!logged) throw new Error("登录失败，请检查账号密码")
            return "ok"
        },
        loginWithWebview: {
            url: "https://www.blmh3.cc/888/?zcv_auth=login&redirect_to=https%3A%2F%2Fwww.blmh3.cc%2F888%2F%3Fzcv_auth%3Daccount",
            checkStatus: (url, title) => {
                let u = String(url == null ? "" : url)
                let q = u.indexOf("?")
                if (q === -1) return false
                let query = u.substring(q + 1)
                let hash = query.indexOf("#")
                if (hash !== -1) query = query.substring(0, hash)
                let pairs = query.split("&")
                for (let i = 0; i < pairs.length; i++) {
                    let kv = pairs[i].split("=")
                    if (kv[0] === "zcv_auth" && kv[1] === "account") return true
                }
                return false
            },
            onLoginSuccess: () => "ok",
        },
        logout: () => {
            Network.deleteCookies("https://www.blmh3.cc")
        },
        registerWebsite: "https://www.blmh3.cc/888/?zcv_auth=register",
    }

    explore = [
        {
            title: "B里漫画",
            type: "multiPageComicList",
            load: async (page) => {
                let p = Number(page) || 1
                let url = p > 1 ? `${this.baseUrl}?paged=${p}` : this.baseUrl
                let html = await this._get(url)
                return this._parseComicList(html)
            },
            onThumbnailLoad: (url) => ({
                url: this._toOriginImageUrl(url),
                headers: this.imageHeaders,
            }),
        },
    ]

    category = {
        title: "B里漫画",
        parts: [
            {
                name: "分类",
                type: "fixed",
                categories: ["全本免费", "未分类", "国漫同人"],
                itemType: "category",
                categoryParams: ["18", "1", "14"],
            },
        ],
        enableRankingPage: false,
    }

    categoryComics = {
        load: async (category, param, options, page) => {
            let catId = param
            if (!catId) {
                if (category === "全本免费") catId = "18"
                else if (category === "未分类") catId = "1"
                else if (category === "国漫同人") catId = "14"
            }
            if (!catId) throw new Error("未知分类")
            let p = Number(page) || 1
            let url = p > 1
                ? `${this.baseUrl}?paged=${p}&cat=${encodeURIComponent(catId)}`
                : `${this.baseUrl}?cat=${encodeURIComponent(catId)}`
            let html = await this._get(url)
            return this._parseComicList(html)
        },
        optionList: [],
        onThumbnailLoad: (url) => ({
            url: this._toOriginImageUrl(url),
            headers: this.imageHeaders,
        }),
    }

    search = {
        load: async (keyword, options, page) => {
            let kw = String(keyword == null ? "" : keyword).trim()
            if (!kw) return { comics: [], maxPage: 1 }
            let p = Number(page) || 1
            let url = p > 1
                ? `${this.baseUrl}?paged=${p}&s=${encodeURIComponent(kw)}`
                : `${this.baseUrl}?s=${encodeURIComponent(kw)}`
            let html = await this._get(url)
            return this._parseComicList(html)
        },
        optionList: [],
        onThumbnailLoad: (url) => ({
            url: this._toOriginImageUrl(url),
            headers: this.imageHeaders,
        }),
    }

    _parseSeriesDetails(doc, key) {
        let title = this._text(doc.querySelector(".zcr-single-info h1")) || this._text(doc.querySelector("h1"))
        if (!title) throw new Error("漫画不存在或已下架")

        let coverImg = doc.querySelector(".zcr-single-cover img")
        let cover = this._imageUrl(coverImg)

        let metaEls = doc.querySelectorAll(".zcr-single-info .zcr-single-meta span")
        let meta = []
        for (let i = 0; i < metaEls.length; i++) {
            let t = this._text(metaEls[i])
            if (t) meta.push(t)
        }
        let desc = this._text(doc.querySelector(".zcr-single-info p"))
        let description = meta.length > 0 ? meta.join(" · ") : desc

        let chapters = new Map()
        let chapterEls = doc.querySelectorAll(".zcr-chapter-list a")
        for (let i = 0; i < chapterEls.length; i++) {
            let a = chapterEls[i]
            let href = this._cleanUrl((a.attributes || {})["href"] || "")
            let m = href.match(/[?&]p=(\d+)/)
            if (!m) continue
            let epId = m[1]
            let name = this._text(a.querySelector("span")) || this._text(a)
            if (title && name.indexOf(title) === 0) {
                name = name.substring(title.length).replace(/^[\s\-_:：·]+/, "").trim()
            }
            let lock = this._text(a.querySelector("em.zcr-chapter-lock"))
            if (lock) {
                if (/vip/i.test(lock)) name += "（VIP）"
                else if (/登录/.test(lock)) name += "（需登录）"
                else name += `（${lock}）`
            }
            if (!name) name = `第${chapters.size + 1}话`
            if (!chapters.has(epId)) chapters.set(epId, name)
        }
        if (chapters.size === 0) {
            throw new Error("未找到章节列表")
        }

        return new ComicDetails({
            id: key,
            title: title,
            subtitle: meta.length > 0 ? meta[0] : "",
            cover: cover,
            description: description,
            tags: {},
            chapters: chapters,
            isFavorite: false,
            url: `${this.baseUrl}?zcv_series_key=${key}`,
        })
    }

    _parseLegacyDetails(doc, postId) {
        let title = this._text(doc.querySelector(".zcr-single-info h1")) || this._text(doc.querySelector("h1"))
        if (!title) throw new Error("漫画不存在或已下架")

        let coverImg = doc.querySelector(".zcr-single-cover img")
        let cover = this._imageUrl(coverImg)

        let metaEls = doc.querySelectorAll(".zcr-single-info .zcr-single-meta span")
        let meta = []
        for (let i = 0; i < metaEls.length; i++) {
            let t = this._text(metaEls[i])
            if (t) meta.push(t)
        }
        let desc = this._text(doc.querySelector(".zcr-single-info p"))
        let description = meta.length > 0 ? meta.join(" · ") : desc

        let cat = ""
        let crumbLinks = doc.querySelectorAll(".zcr-breadcrumb a")
        for (let i = 0; i < crumbLinks.length; i++) {
            if ((crumbLinks[i].attributes || {})["rel"] === "category") {
                cat = this._text(crumbLinks[i])
                break
            }
        }
        let tags = {}
        if (cat) tags["分类"] = [cat]

        let chapterMatch = title.match(/第\s*\d+\s*[话話章回]/) || title.match(/第\s*[0-9一二三四五六七八九十百千]+\s*[话話章回]/)
        let chapterName = chapterMatch ? chapterMatch[0] : "阅读本章"
        let chapters = new Map()
        chapters.set(postId, chapterName)

        return new ComicDetails({
            id: "p_" + postId,
            title: title,
            subtitle: meta.length > 0 ? meta[0] : "",
            cover: cover,
            description: description,
            tags: tags,
            chapters: chapters,
            isFavorite: false,
            url: `${this.baseUrl}?p=${postId}`,
        })
    }

    comic = {
        loadInfo: async (id) => {
            let raw = String(id == null ? "" : id).trim()
            let key = this._extractSeriesKey(raw)
            let doc = null

            if (!key) {
                let m = raw.match(/^(?:p_|ep_)?(\d+)$/) || raw.match(/[?&]p=(\d+)/)
                if (!m) throw new Error("无效的漫画 ID")
                let postId = m[1]
                let html = await this._get(`${this.baseUrl}?p=${postId}`)
                doc = new HtmlDocument(html)
                let links = doc.querySelectorAll("a")
                for (let i = 0; i < links.length; i++) {
                    let href = this._cleanUrl((links[i].attributes || {})["href"] || "")
                    let k = this._extractSeriesKey(href)
                    if (k) {
                        key = k
                        break
                    }
                }
                if (!key) {
                    return this._parseLegacyDetails(doc, postId)
                }
                doc = null
            }

            if (!doc) {
                let html = await this._get(`${this.baseUrl}?zcv_series_key=${encodeURIComponent(key)}`)
                doc = new HtmlDocument(html)
            }
            return this._parseSeriesDetails(doc, key)
        },
        onThumbnailLoad: (url) => ({
            url: this._toOriginImageUrl(url),
            headers: this.imageHeaders,
        }),
        loadEp: async (comicId, epId) => {
            let raw = String(epId == null ? "" : epId).trim()
            let m = raw.match(/[?&]p=(\d+)/) || raw.match(/^p_(\d+)$/) || raw.match(/^(\d+)$/)
            if (!m) throw new Error("无效的章节 ID")
            let postId = m[1]
            let html = await this._get(`${this.baseUrl}?p=${postId}`)
            let doc = new HtmlDocument(html)

            let gate = doc.querySelector(".zcr-access-gate")
            if (gate) {
                let heading = this._text(gate.querySelector("h2"))
                let msg = this._text(gate.querySelector("p"))
                if (/vip/i.test(heading + " " + msg)) {
                    throw new Error("该章节为 VIP 内容，需要开通 VIP 后阅读")
                }
                throw new Error("该章节需要登录后阅读（请先在源账号中登录站点）")
            }

            let imgs = doc.querySelectorAll(".zcr-reader-images img")
            if (imgs.length === 0) imgs = doc.querySelectorAll("#reader img")
            let images = []
            let seen = {}
            for (let i = 0; i < imgs.length; i++) {
                let url = this._imageUrl(imgs[i])
                if (!url) continue
                if (!/^https?:\/\//i.test(url)) continue
                if (seen[url]) continue
                seen[url] = true
                images.push(url)
            }
            if (images.length === 0) {
                let h1 = this._text(doc.querySelector("h1"))
                throw new Error(`未找到章节图片${h1 ? "：" + h1 : ""}，章节可能已下架或受限`)
            }
            return { images: images }
        },
        onImageLoad: (url, comicId, epId) => {
            let originUrl = this._toOriginImageUrl(url)
            return {
                url: originUrl,
                headers: this.imageHeaders,
                onLoadFailed: this._makeImageRetry(originUrl),
            }
        },
        idMatch: "^(?:[a-fA-F0-9]{32}|https?://[^\\s]*[?&]zcv_series_key=[a-fA-F0-9]{32}.*)$",
        link: {
            domains: ["www.blmh3.cc", "blmh3.cc"],
            linkToId: (url) => {
                let key = this._extractSeriesKey(url)
                if (key) return key
                let m = String(url == null ? "" : url).match(/[?&]p=(\d+)/)
                if (m) return "p_" + m[1]
                return null
            },
        },
    }
}
