/** @type {import('./_venera_.js')} */
class ManWa extends ComicSource {
  name = "漫蛙";
  key = "manwaba";
  version = "1.2.2";
  minAppVersion = "1.6.0";
  url = "https://137syh.github.io/venera-syh/manwa.js";

  lines = [
    { value: "www.manwacs.cc", text: "线路 1（www.manwacs.cc）" },
    { value: "manwabc.cc", text: "线路 2（manwabc.cc）" },
    { value: "www.manwabt.cc", text: "线路 3（www.manwabt.cc）" },
    { value: "manwayy.cc", text: "线路 4（manwayy.cc）" },
    { value: "www.manwawz.cc", text: "线路 5（www.manwawz.cc）" },
  ];

  imageLines = ["tu.mhttu.cc", "tu.mwzu.cc", "mwtuyi.cc", "52.128.238.250:5367"];

  imageSamplePaths = [
    "/en_images/20255/94789/1361313/0.jpg",
    "/en_images/20255/94789/1361313/1.jpg",
    "/en_images/20255/94789/1361313/2.jpg",
  ];

  userAgent =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36";

  tagPaths = {
    "热血": "/hotblooded", "玄幻": "/xuanhuan", "恋爱": "/romance", "冒险": "/adventure", "古风": "/historical",
    "都市": "/urban", "穿越": "/transmigration", "奇幻": "/fantasy", "搞笑": "/comedy", "少男": "/shounen",
    "战斗": "/action", "重生": "/rebirth", "逆袭": "/counterattack", "爆笑": "/hilarious", "少年": "/youth",
    "系统": "/system", "BL": "/bl", "韩漫": "/manhwa", "完整版": "/fullversion", "19r": "/19plus", "台版": "/taiwanver",
  };

  settings = {
    line: {
      title: "Site Line",
      type: "select",
      options: [
        { value: "auto", text: "自动（测速优选 + 故障切换）" },
        ...this.lines,
        { value: "custom", text: "自定义域名" },
      ],
      default: "auto",
    },
    imageLine: {
      title: "Image Line",
      type: "select",
      options: [
        { value: "auto", text: "自动（测速优选 + 失败回退）" },
        { value: "tu.mhttu.cc", text: "图床 1（tu.mhttu.cc）" },
        { value: "tu.mwzu.cc", text: "图床 2（tu.mwzu.cc）" },
        { value: "mwtuyi.cc", text: "图床 3（mwtuyi.cc）" },
        { value: "52.128.238.250:5367", text: "图床 4（IP 直连，证书可能不受信任）" },
        { value: "original", text: "保留接口原始地址" },
        { value: "custom", text: "自定义图床域名" },
      ],
      default: "auto",
    },
    customLine: {
      title: "Custom Site Domain",
      type: "input",
      validator: "^[a-zA-Z0-9.-]+(:\\d+)?$",
      default: "",
    },
    customImageLine: {
      title: "Custom Image Domain",
      type: "input",
      validator: "^[a-zA-Z0-9.-]+(:\\d+)?$",
      default: "",
    },
    optimizeNodes: {
      title: "Optimize Nodes",
      type: "callback",
      buttonText: "Start Test",
      callback: () => this.optimizeNodes(),
    },
    imageSpeedTest: {
      title: "Image Speed Test",
      type: "callback",
      buttonText: "Start Test",
      callback: () => this.testImageSpeed(),
    },
    autoSwitch: {
      title: "Auto Switch Line on Failure",
      type: "switch",
      default: true,
    },
    requestTimeout: {
      title: "Request Timeout",
      type: "select",
      options: [
        { value: "10", text: "10 秒" },
        { value: "15", text: "15 秒" },
        { value: "20", text: "20 秒" },
        { value: "30", text: "30 秒" },
      ],
      default: "15",
    },
    retryCount: {
      title: "Retry Count",
      type: "select",
      options: [
        { value: "0", text: "0 次" },
        { value: "1", text: "1 次" },
        { value: "2", text: "2 次" },
        { value: "3", text: "3 次" },
      ],
      default: "2",
    },
    pageSize: {
      title: "Page Size",
      type: "select",
      options: [
        { value: "20", text: "20" },
        { value: "40", text: "40" },
        { value: "60", text: "60" },
      ],
      default: "20",
    },
    chapterOrder: {
      title: "Chapter Order",
      type: "select",
      options: [
        { value: "asc", text: "正序（第 1 话在前）" },
        { value: "desc", text: "倒序（最新在前）" },
      ],
      default: "asc",
    },
    showStats: {
      title: "Show Stats in Details",
      type: "switch",
      default: true,
    },
    openNav: {
      title: "Open Publish Page",
      type: "callback",
      buttonText: "Open",
      callback: () => {
        UI.launchUrl("https://www.su7.la/");
      },
    },
  };

  translation = {
    "zh_CN": {
      "Site Line": "站点线路",
      "Image Line": "图片线路",
      "Custom Site Domain": "自定义站点域名（不含 https://，如 manwabc.cc）",
      "Custom Image Domain": "自定义图床域名（不含 https://）",
      "Optimize Nodes": "节点优选（站点线路测速）",
      "Image Speed Test": "图片测速（下载速度）",
      "Start Test": "开始测速",
      "Auto Switch Line on Failure": "请求失败时自动切换线路",
      "Request Timeout": "请求超时",
      "Retry Count": "单线路重试次数",
      "Page Size": "搜索/分类每页数量",
      "Chapter Order": "章节排序",
      "Show Stats in Details": "详情页显示收藏/人气统计",
      "Open Publish Page": "漫蛙发布页（防失联，可查最新地址）",
      "Open": "打开 su7.la",
    },
    "zh_TW": {
      "Site Line": "站點線路",
      "Image Line": "圖片線路",
      "Custom Site Domain": "自訂站點域名（不含 https://，如 manwabc.cc）",
      "Custom Image Domain": "自訂圖床域名（不含 https://）",
      "Optimize Nodes": "節點優選（站點線路測速）",
      "Image Speed Test": "圖片測速（下載速度）",
      "Start Test": "開始測速",
      "Auto Switch Line on Failure": "請求失敗時自動切換線路",
      "Request Timeout": "請求逾時",
      "Retry Count": "單線路重試次數",
      "Page Size": "搜尋/分類每頁數量",
      "Chapter Order": "章節排序",
      "Show Stats in Details": "詳情頁顯示收藏/人氣統計",
      "Open Publish Page": "漫蛙發布頁（防失聯，可查最新地址）",
      "Open": "打開 su7.la",
    },
  };

  cleanHost(v) {
    return String(v || "").trim().replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
  }

  settingInt(key, def) {
    const v = parseInt(this.loadSetting(key), 10);
    return isNaN(v) ? def : v;
  }

  _cleanError(message) {
    const e = new Error(message);
    e.stack = message;
    return e;
  }

  formatSpeed(speedMBps) {
    if (speedMBps >= 1) return `${speedMBps.toFixed(2)} MB/s`;
    return `${(speedMBps * 1024).toFixed(1)} KB/s`;
  }

  formatSize(bytes) {
    if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  get siteHost() {
    const line = this.loadSetting("line") || "auto";
    if (line === "custom") {
      const c = this.cleanHost(this.loadSetting("customLine"));
      if (c) return c;
    } else if (line !== "auto") {
      return line;
    }
    return this.loadData("activeLine") || this.loadData("fastestLine") || this.lines[0].value;
  }

  get api() {
    return `https://${this.siteHost}/api`;
  }

  headers(host) {
    return {
      "User-Agent": this.userAgent,
      "Referer": `https://${host || this.siteHost}/`,
    };
  }

  async fetchJson(url, { method = "GET", params, headers, payload } = {}) {
    if (params) {
      const qs = Object.keys(params)
        .filter(k => params[k] !== undefined && params[k] !== null)
        .map(k => `${k}=${encodeURIComponent(params[k])}`)
        .join("&");
      if (qs) url += (url.includes("?") ? "&" : "?") + qs;
    }
    const retries = this.settingInt("retryCount", 2);
    const timeoutMs = this.settingInt("requestTimeout", 15) * 1000;
    const autoSwitch = this.loadSetting("autoSwitch") ?? true;
    const primary = this.siteHost;
    const hosts = [primary];
    if (autoSwitch) {
      for (const l of this.lines) if (l.value !== primary) hosts.push(l.value);
    }
    let lastError;
    for (const host of hosts) {
      const target = url.replace(/^https?:\/\/[^/]+/i, `https://${host}`);
      for (let i = 0; i <= retries; i++) {
        try {
          const res = await Promise.race([
            Network.sendRequest(method, target, { ...this.headers(host), ...headers }, payload),
            new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), timeoutMs)),
          ]);
          if (res.status !== 200) throw `HTTP ${res.status}`;
          const json = JSON.parse(res.body);
          if (json && json.code !== undefined && json.code !== 200) throw `${json.msg || "code " + json.code}`;
          if (this.loadData("activeLine") !== host) this.saveData("activeLine", host);
          return json;
        } catch (e) {
          lastError = e;
          if (i < retries) await new Promise(r => setTimeout(r, 800 * (i + 1)));
        }
      }
    }
    throw this._cleanError(`请求失败: ${lastError}`);
  }

  async optimizeNodes() {
    UI.showMessage("正在测试站点线路延迟...");
    const testNode = async (host) => {
      const start = Date.now();
      try {
        const res = await Promise.race([
          Network.sendRequest("GET", `https://${host}/api/home?page=1&pageSize=1&type=&flag=false`, this.headers(host)),
          new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 5000)),
        ]);
        if (res.status !== 200) return { host, success: false, latency: 0 };
        return { host, success: true, latency: Date.now() - start };
      } catch (e) {
        return { host, success: false, latency: 0 };
      }
    };
    const nodeResults = await Promise.all(this.lines.map(l => testNode(l.value)));
    const results = this.lines.map((l, i) => ({ index: i + 1, host: l.value, ...nodeResults[i] }));
    results.sort((a, b) => {
      if (!a.success && !b.success) return 0;
      if (!a.success) return 1;
      if (!b.success) return -1;
      return a.latency - b.latency;
    });
    const ok = results.filter(r => r.success);
    if (ok.length) {
      this.saveData("fastestLine", ok[0].host);
      this.saveData("activeLine", ok[0].host);
    }
    let message = "节点延迟测试结果:\n\n";
    results.forEach((r, i) => {
      const status = r.success ? `${r.latency}ms` : "连接失败";
      const mark = i === 0 && r.success ? " 👈 最快" : "";
      message += `线路${r.index}: ${r.host}\n延迟: ${status}${mark}\n\n`;
    });
    if (!ok.length) message += "所有节点均连接失败，请检查网络后重试";
    UI.showDialog("节点延迟", message, [
      { text: "关闭", callback: () => {} },
      { text: "重新测试", callback: () => setTimeout(() => this.optimizeNodes(), 100) },
    ]);
  }

  async _downloadImage(url, timeoutMs) {
    try {
      const res = await Promise.race([
        fetch(url, { headers: this.imageHeaders() }),
        new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), timeoutMs)),
      ]);
      if (res.status !== 200) return null;
      return await res.arrayBuffer();
    } catch (e) {
      return null;
    }
  }

  async _testImageHost(host) {
    const startTime = Date.now();
    const results = await Promise.all(
      this.imageSamplePaths.map(p => this._downloadImage(`https://${host}${p}`, 8000))
    );
    let totalSize = 0;
    let anySuccess = false;
    for (const data of results) {
      if (data !== null) {
        totalSize += data.byteLength;
        anySuccess = true;
      }
    }
    if (!anySuccess || totalSize === 0) return { speed: 0, size: 0, success: false };
    const elapsed = (Date.now() - startTime) / 1000;
    return { speed: (totalSize / 1024 / 1024) / elapsed, size: totalSize, success: true };
  }

  async testImageSpeed() {
    UI.showMessage("正在测试图片下载速度...");
    const hosts = this.imageLines;
    const results = await Promise.all(hosts.map(h => this._testImageHost(h)));
    const rows = hosts.map((h, i) => ({ index: i + 1, host: h, ...results[i] }));
    rows.sort((a, b) => {
      if (!a.success && !b.success) return 0;
      if (!a.success) return 1;
      if (!b.success) return -1;
      return b.speed - a.speed;
    });
    const ok = rows.filter(r => r.success);
    if (ok.length) this.saveData("fastestImageLine", ok[0].host);
    let message = "图片下载测速结果:\n\n";
    rows.forEach((r, i) => {
      const status = r.success ? `${this.formatSpeed(r.speed)}  (${this.formatSize(r.size)})` : "连接失败";
      const mark = i === 0 && r.success ? " 👈 最快" : "";
      message += `图床${r.index}: ${r.host}\n速度: ${status}${mark}\n\n`;
    });
    if (!ok.length) message += "所有图床均连接失败，请检查网络后重试";
    UI.showDialog("图片测速", message, [
      { text: "关闭", callback: () => {} },
      { text: "重新测速", callback: () => setTimeout(() => this.testImageSpeed(), 100) },
    ]);
  }

  imageTargetHost() {
    const mode = this.loadSetting("imageLine") || "auto";
    if (mode === "custom") {
      const c = this.cleanHost(this.loadSetting("customImageLine"));
      if (c) return c;
    } else if (mode !== "auto" && mode !== "original") {
      return mode;
    }
    return this.loadData("fastestImageLine") || this.imageLines[0];
  }

  normalizeImageUrl(url) {
    let value = String(url || "").trim();
    if (!value) return "";
    if (value.startsWith("//")) value = `https:${value}`;
    if ((this.loadSetting("imageLine") || "auto") === "original") return value;
    return value.replace(/^https?:\/\/[^/]+/i, `https://${this.imageTargetHost()}`);
  }

  urlPath(url) {
    return String(url || "").trim()
      .replace(/^https?:/i, "")
      .replace(/^\/\//, "")
      .replace(/^[^/]*/, "");
  }

  imageHeaders() {
    return {
      "User-Agent": this.userAgent,
      "Referer": `https://${this.siteHost}/`,
      "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
    };
  }

  decryptImageBuffer(buffer) {
    const view = new Uint8Array(buffer);
    const isImage =
      (view[0] === 0xff && view[1] === 0xd8) ||
      (view[0] === 0x89 && view[1] === 0x50) ||
      (view[0] === 0x47 && view[1] === 0x49) ||
      (view[0] === 0x52 && view[1] === 0x49);
    if (isImage) return buffer;
    try {
      if (view.length <= 16) return buffer;
      const iv = buffer.slice(0, 16);
      const ciphertext = buffer.slice(16);
      const keyStr = "0B6666A0-BB59-1381-B746-a0E4C9AC";
      const key = Convert.encodeUtf8(keyStr).slice(0, 32);
      return Convert.decryptAesCbc(ciphertext, key, iv);
    } catch (e) {
      console.error("图片解密失败:", e);
      return buffer;
    }
  }

  imageLoadConfig(url) {
    const mode = this.loadSetting("imageLine") || "auto";
    const path = this.urlPath(url);
    let hosts;
    if (mode === "original") {
      const m = String(url || "").match(/^https?:\/\/([^/]+)/i);
      const orig = m ? m[1] : this.imageTargetHost();
      hosts = [orig].concat(this.imageLines.filter(h => h !== orig));
    } else {
      const target = this.imageTargetHost();
      hosts = [target].concat(this.imageLines.filter(h => h !== target));
    }
    const make = (i) => {
      const cfg = {
        url: `https://${hosts[i]}${path}`,
        headers: this.imageHeaders(),
        onResponse: (buffer) => this.decryptImageBuffer(buffer),
      };
      if (i + 1 < hosts.length) cfg.onLoadFailed = () => make(i + 1);
      return cfg;
    };
    return make(0);
  }

  parseComic(c) {
    return new Comic({
      id: (c.id || "").toString(),
      title: c.title || "未知标题",
      subTitle: c.author || "",
      cover: this.normalizeImageUrl(c.pic || c.cover || c.image || ""),
      description: c.description || c.intro || "",
      tags: (c.tags || "").split(",").filter(t => t),
      sourceKey: this.key,
    });
  }

  async loadCate(tag, sort, status, day, page) {
    const pageSize = this.settingInt("pageSize", 20);
    const path = this.tagPaths[tag] || "";
    const payload = JSON.stringify({
      page: { page, pageSize },
      category: "comic",
      sort,
      comic: { status, day, tag: tag || "", level: 0, areaId: 0 },
    });
    const res = await this.fetchJson(`${this.api}/cate${path}`, {
      method: "POST",
      payload,
      headers: { "Content-Type": "application/json" },
    });
    const data = res.data || {};
    const list = data.list || [];
    const total = data.total || (data.pagination && data.pagination.total) || 0;
    return {
      comics: list.map(c => this.parseComic(c)),
      maxPage: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  explore = [
    {
      title: this.name,
      type: "singlePageWithMultiPart",
      load: async (page) => {
        const res = await this.fetchJson(`${this.api}/home`, { params: { page: 1, pageSize: 6, type: "", flag: false } });
        const data = res.data || {};
        const parts = {
          "热门漫画": data.comicList || [],
          "最新完整版": data.gufengList || [],
          "最新更新": data.xuanhuanList || [],
          "热门收藏": data.xiaoyuanList || [],
        };
        const result = {};
        for (const k in parts) {
          const comics = parts[k].map(c => this.parseComic(c));
          if (comics.length) result[k] = comics;
        }
        return result;
      },
    },
  ];

  category = {
    title: this.name,
    parts: [
      {
        name: "发现",
        type: "fixed",
        categories: ["最新更新", "热门收藏"],
        itemType: "category",
        categoryParams: ["sort:0", "sort:4"],
      },
      {
        name: "类型",
        type: "fixed",
        categories: ["全部", "热血", "玄幻", "恋爱", "冒险", "古风", "都市", "穿越", "奇幻", "其他", "搞笑", "少男", "战斗", "重生", "逆袭", "爆笑", "少年", "后宫", "系统", "BL", "韩漫", "完整版", "19r", "台版"],
        itemType: "category",
        categoryParams: ["", "热血", "玄幻", "恋爱", "冒险", "古风", "都市", "穿越", "奇幻", "其他", "搞笑", "少男", "战斗", "重生", "逆袭", "爆笑", "少年", "后宫", "系统", "BL", "韩漫", "完整版", "19r", "台版"],
      },
      {
        name: "进度",
        type: "fixed",
        categories: ["连载中", "已完结"],
        itemType: "category",
        categoryParams: ["status:0", "status:1"],
      },
      {
        name: "更新日",
        type: "fixed",
        categories: ["周一", "周二", "周三", "周四", "周五", "周六", "周日"],
        itemType: "category",
        categoryParams: ["day:1", "day:2", "day:3", "day:4", "day:5", "day:6", "day:7"],
      },
    ],
    enableRankingPage: true,
  };

  categoryComics = {
    load: async (category, param, options, page) => {
      let tag = param || "";
      let status = parseInt(options[0] === "2" ? -1 : (options[0] || -1), 10);
      let day = parseInt(options[1] || 0, 10);
      let sort = parseInt(options[2] || 0, 10);
      if (tag.startsWith("status:")) {
        status = parseInt(tag.slice(7), 10);
        tag = "";
      } else if (tag.startsWith("day:")) {
        day = parseInt(tag.slice(4), 10);
        tag = "";
      } else if (tag.startsWith("sort:")) {
        sort = parseInt(tag.slice(5), 10);
        tag = "";
      }
      return this.loadCate(tag, sort, status, day, page);
    },
    optionList: [
      { options: ["2-全部", "0-连载中", "1-已完结"] },
      { options: ["0-全部", "1-周一", "2-周二", "3-周三", "4-周四", "5-周五", "6-周六", "7-周日"] },
      { options: ["0-更新", "1-新作", "2-畅销", "3-热门", "4-收藏"] },
    ],
    ranking: {
      options: ["3-热门", "2-畅销", "4-收藏", "1-新作", "0-更新"],
      load: async (option, page) => this.loadCate("", parseInt(option, 10) || 0, -1, 0, page),
    },
  };

  search = {
    load: async (keyword, options, page) => {
      const pageSize = this.settingInt("pageSize", 20);
      const res = await this.fetchJson(`${this.api}/search`, { params: { keyword, type: "mh", page, pageSize } });
      const data = res.data || {};
      const total = data.total || 0;
      return {
        comics: (data.list || []).map(item => this.parseComic(item)),
        maxPage: Math.max(1, Math.ceil(total / pageSize)),
      };
    },
  };

  comic = {
    loadInfo: async (id) => {
      const detail = await this.fetchJson(`${this.api}/comic/${id}`, {});
      const data = detail.data || {};
      const comicId = data.id || id;
      const chapterApi = `${this.api}/comic/chapter`;
      const pageSize = 100;
      const first = await this.fetchJson(chapterApi, { params: { comicId, page: 1, pageSize } });
      const total = (first.pagination && first.pagination.total) || 0;
      let items = first.data || [];
      const totalPages = Math.ceil(total / pageSize);
      if (totalPages > 1) {
        const tasks = [];
        for (let p = 2; p <= totalPages && p <= 100; p++) {
          tasks.push(this.fetchJson(chapterApi, { params: { comicId, page: p, pageSize } }).catch(() => null));
        }
        const results = await Promise.all(tasks);
        results.forEach(r => { if (r && r.data) items = items.concat(r.data); });
      }
      items.sort((a, b) => (a.sortId || 0) - (b.sortId || 0));
      if ((this.loadSetting("chapterOrder") || "asc") === "desc") items.reverse();
      const chapters = new Map();
      items.forEach(item => {
        chapters.set((item.id || "").toString(), (item.title || "未命名").toString());
      });

      const tags = {
        "类型": (data.tags || "").split(",").filter(t => t),
        "状态": [data.status == 0 ? "连载中" : "已完结"],
      };
      if (data.alias) tags["别名"] = [data.alias];

      let description = data.intro || "";
      if ((this.loadSetting("showStats") ?? true) && (data.collection || data.tHits)) {
        description += `\n\n收藏 ${data.collection || 0} · 总人气 ${data.tHits || 0} · 月人气 ${data.mHits || 0} · 周人气 ${data.wHits || 0}`;
      }
      const fmtDate = t => (t ? new Date(t * 1000).toISOString().slice(0, 10) : "");

      return new ComicDetails({
        title: (data.title || "未知").toString(),
        subTitle: (data.author || "").toString(),
        cover: this.normalizeImageUrl(data.cover || data.pic || data.image || ""),
        tags,
        chapters,
        description,
        updateTime: fmtDate(data.editTime),
        uploadTime: fmtDate(data.createTime),
        url: `https://${this.siteHost}/comic/${comicId}`,
      });
    },

    loadEp: async (comicId, epId) => {
      const imgApi = `${this.api}/comic/image/${epId}`;
      const pageSize = 25;
      const first = await this.fetchJson(imgApi, { params: { page: 1, pageSize } });
      const data = first.data || {};
      const pg = data.pagination || {};
      const totalPages = pg.total_pages || Math.ceil((pg.total || 0) / pageSize) || 1;
      let rawImages = data.images || [];
      if (totalPages > 1) {
        const tasks = [];
        for (let p = 2; p <= totalPages; p++) {
          tasks.push(this.fetchJson(imgApi, { params: { page: p, pageSize } }).catch(() => null));
        }
        const results = await Promise.all(tasks);
        results.forEach(r => { if (r && r.data && r.data.images) rawImages = rawImages.concat(r.data.images); });
      }
      const images = rawImages
        .map(item => this.normalizeImageUrl(item.url || item.pic || item.image || ""))
        .filter(u => u);
      return { images, headers: this.imageHeaders() };
    },

    onImageLoad: (url, comicId, epId) => this.imageLoadConfig(url),
    onThumbnailLoad: (url) => this.imageLoadConfig(url),

    onClickTag: (namespace, tag) => ({ action: "search", keyword: tag }),

    idMatch: "^\\d+$",
    link: {
      domains: ["www.manwacs.cc", "manwabc.cc", "www.manwabt.cc", "manwayy.cc", "www.manwawz.cc", "manwali.cc"],
      linkToId: (url) => {
        const m = String(url).match(/\/comic\/(\d+)/);
        return m ? m[1] : null;
      },
    },
  };
}