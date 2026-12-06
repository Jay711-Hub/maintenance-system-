// 测试环境初始化：注入 fake-indexeddb，使 Dexie 等可在 Node/jsdom 下运行
import 'fake-indexeddb/auto'
