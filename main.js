/**
 * ========================================
 * Ethereum 区块链交互工具
 * ========================================
 * 功能说明：
 * 1. 连接 MetaMask 钱包
 * 2. 16进制数据与文本之间的转换
 * 3. 发送交易和16进制数据到区块链
 * 4. 查询交易详情
 * 5. 查看账户交易历史
 * 6. 网络切换（支持多个测试网和主网）
 */

// 导入 ethers.js 库 - 用于与以太坊区块链交互
import { ethers } from 'ethers';

// ========================================
// 全局变量定义
// ========================================

/**
 * provider - 区块链数据提供者
 * 用于读取区块链数据（查询余额、交易、区块等）
 * 不需要私钥，只能读取数据
 */
let provider = null;

/**
 * signer - 签名者
 * 用于签署交易并发送到区块链
 * 需要私钥（通过 MetaMask 管理），可以发送交易
 */
let signer = null;

/**
 * userAddress - 用户的以太坊地址
 * 格式：0x 开头的42位十六进制字符串
 * 例如：0x1234567890123456789012345678901234567890
 */
let userAddress = null;

// ========================================
// 网络配置对象
// ========================================
/**
 * NETWORKS - 支持的区块链网络配置
 * 每个网络包含以下信息：
 * - name: 网络名称
 * - chainId: 链ID（十六进制格式，用于 MetaMask API）
 * - rpcUrls: RPC节点地址（用于连接区块链）
 * - nativeCurrency: 原生代币信息（名称、符号、小数位数）
 * - blockExplorerUrls: 区块浏览器地址（用于查看交易详情）
 */
const NETWORKS = {
    // 以太坊主网 - 真实的资产，不建议用于测试
    1: {
        name: 'Ethereum 主网',
        chainId: '0x1',  // 十进制 1
        rpcUrls: ['https://eth.llamarpc.com'],
        nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
        blockExplorerUrls: ['https://etherscan.io']
    },
    // Sepolia 测试网 - 推荐使用，最新的以太坊测试网
    11155111: {
        name: 'Sepolia 测试网',
        chainId: '0xaa36a7',  // 十进制 11155111
        rpcUrls: ['https://rpc.sepolia.org'],
        nativeCurrency: { name: 'Sepolia ETH', symbol: 'ETH', decimals: 18 },
        blockExplorerUrls: ['https://sepolia.etherscan.io']
    },
    // Goerli 测试网 - 即将弃用
    5: {
        name: 'Goerli 测试网',
        chainId: '0x5',  // 十进制 5
        rpcUrls: ['https://goerli.infura.io/v3/'],
        nativeCurrency: { name: 'Goerli ETH', symbol: 'ETH', decimals: 18 },
        blockExplorerUrls: ['https://goerli.etherscan.io']
    },
    // Holesky 测试网 - 主要用于验证者测试
    17000: {
        name: 'Holesky 测试网',
        chainId: '0x4268',  // 十进制 17000
        rpcUrls: ['https://rpc.holesky.ethpandaops.io'],
        nativeCurrency: { name: 'Holesky ETH', symbol: 'ETH', decimals: 18 },
        blockExplorerUrls: ['https://holesky.etherscan.io']
    },
    // Polygon Mumbai 测试网 - Polygon 链的测试网
    80001: {
        name: 'Polygon Mumbai',
        chainId: '0x13881',  // 十进制 80001
        rpcUrls: ['https://rpc-mumbai.maticvigil.com'],
        nativeCurrency: { name: 'MATIC', symbol: 'MATIC', decimals: 18 },
        blockExplorerUrls: ['https://mumbai.polygonscan.com']
    },
    // Arbitrum Sepolia 测试网 - Arbitrum L2 的测试网
    421614: {
        name: 'Arbitrum Sepolia',
        chainId: '0x66eee',  // 十进制 421614
        rpcUrls: ['https://sepolia-rollup.arbitrum.io/rpc'],
        nativeCurrency: { name: 'Arbitrum ETH', symbol: 'ETH', decimals: 18 },
        blockExplorerUrls: ['https://sepolia.arbiscan.io']
    }
};

// ========================================
// 1. 钱包连接功能
// ========================================
/**
 * 连接 MetaMask 钱包
 * 功能：
 * - 检查是否安装 MetaMask
 * - 请求用户授权连接钱包
 * - 获取用户地址、网络信息、余额
 * - 监听账户和网络变化
 */
document.getElementById('connectWallet').addEventListener('click', async () => {
    try {
        // 检查浏览器是否安装了 MetaMask
        // window.ethereum 是 MetaMask 注入到浏览器的对象
        if (typeof window.ethereum === 'undefined') {
            alert('请安装 MetaMask!');
            return;
        }

        // 请求连接钱包
        // eth_requestAccounts 会弹出 MetaMask 授权窗口
        // 用户同意后，返回授权的账户地址数组
        await window.ethereum.request({ method: 'eth_requestAccounts' });

        // 创建 provider（提供者）
        // BrowserProvider 会使用 MetaMask 作为以太坊节点
        // provider 只能读取区块链数据，不能签署交易
        provider = new ethers.BrowserProvider(window.ethereum);

        // 创建 signer（签名者）
        // signer 包含私钥（由 MetaMask 管理），可以签署交易
        signer = await provider.getSigner();

        // 获取用户的以太坊地址
        userAddress = await signer.getAddress();

        // 获取当前连接的网络信息
        // network 对象包含：name（网络名称）、chainId（链ID）等
        const network = await provider.getNetwork();

        // 获取用户在当前网络的余额（单位：Wei）
        // 1 ETH = 10^18 Wei
        const balance = await provider.getBalance(userAddress);

        // 检查是否是主网（Chain ID = 1）
        // 主网使用真实的 ETH，需要特别提醒用户
        // 注意：chainId 是 BigInt 类型，所以用 1n 比较
        const isMainnet = network.chainId === 1n;
        const networkWarning = isMainnet ?
            '<div class="info-item" style="color: #f44336; font-weight: bold;">⚠️ 警告：当前在主网，请小心操作！建议切换到测试网。</div>' :
            '';

        // 从配置中获取网络的友好名称
        // Number(network.chainId) 将 BigInt 转为普通数字
        const networkName = NETWORKS[Number(network.chainId)]?.name || network.name;

        // 在页面上显示钱包信息
        const walletInfo = document.getElementById('walletInfo');
        walletInfo.className = 'wallet-connected';
        walletInfo.innerHTML = `
            <div class="info-item">
                <span class="info-label">地址:</span> ${userAddress}
            </div>
            <div class="info-item">
                <span class="info-label">网络:</span> ${networkName} (Chain ID: ${network.chainId})
            </div>
            <div class="info-item">
                <span class="info-label">余额:</span> ${ethers.formatEther(balance)} ETH
            </div>
            ${networkWarning}
        `;

        // 监听账户变化事件
        // 当用户在 MetaMask 中切换账户时触发
        window.ethereum.on('accountsChanged', (accounts) => {
            if (accounts.length === 0) {
                // 用户断开了所有账户连接
                walletInfo.innerHTML = '<p class="error">钱包已断开连接</p>';
            } else {
                // 用户切换到了另一个账户，刷新页面以更新信息
                location.reload();
            }
        });

        // 监听网络变化事件
        // 当用户在 MetaMask 中切换网络时触发
        window.ethereum.on('chainChanged', () => {
            // 网络变化后，刷新页面以确保 provider 使用新网络
            location.reload();
        });

    } catch (error) {
        // 捕获并处理错误（如用户拒绝连接）
        console.error('连接钱包失败:', error);
        alert('连接钱包失败: ' + error.message);
    }
});

// ========================================
// 2. 16进制数据转换功能
// ========================================

/**
 * 文本转16进制
 * 用途：将普通文本转换为16进制格式，以便发送到区块链
 * 原理：文本 → UTF-8字节数组 → 16进制字符串
 */
document.getElementById('textToHex').addEventListener('click', () => {
    // 获取用户输入的文本
    const text = document.getElementById('textInput').value;
    if (!text) {
        alert('请输入文本');
        return;
    }

    try {
        // 转换过程：
        // 1. ethers.toUtf8Bytes(text) - 将文本转换为 UTF-8 编码的字节数组
        //    例如："你好" → [228, 189, 160, 229, 165, 189]
        // 2. ethers.hexlify() - 将字节数组转换为16进制字符串
        //    例如：[228, 189, 160] → "0xe4bda0"
        const hexString = ethers.hexlify(ethers.toUtf8Bytes(text));

        // 显示转换结果
        document.getElementById('hexResult').innerHTML = `
            <div class="success">
                <div class="info-item">
                    <span class="info-label">原始文本:</span> ${text}
                </div>
                <div class="info-item">
                    <span class="info-label">16进制:</span> ${hexString}
                </div>
                <div class="info-item">
                    <span class="info-label">长度:</span> ${hexString.length - 2} 字符 (${(hexString.length - 2) / 2} 字节)
                </div>
            </div>
        `;
        // 说明：hexString.length - 2 是因为要去掉开头的 "0x"
        // 每2个16进制字符 = 1个字节
    } catch (error) {
        document.getElementById('hexResult').innerHTML = `<p class="error">转换失败: ${error.message}</p>`;
    }
});

/**
 * 16进制转文本
 * 用途：将区块链上的16进制数据解码为可读的文本
 * 原理：16进制字符串 → UTF-8字节数组 → 文本
 */
document.getElementById('hexToText').addEventListener('click', () => {
    // 获取用户输入的16进制数据
    const hex = document.getElementById('hexInput').value.trim();
    if (!hex) {
        alert('请输入16进制数据');
        return;
    }

    try {
        // 确保16进制字符串有 "0x" 前缀
        // 以太坊的16进制数据必须以 0x 开头
        const hexString = hex.startsWith('0x') ? hex : '0x' + hex;

        // 将16进制字符串转换为 UTF-8 文本
        // 例如："0xe4bda0e5a5bd" → "你好"
        const text = ethers.toUtf8String(hexString);

        // 显示解码结果
        document.getElementById('textResult').innerHTML = `
            <div class="success">
                <div class="info-item">
                    <span class="info-label">16进制:</span> ${hexString}
                </div>
                <div class="info-item">
                    <span class="info-label">解码文本:</span> ${text}
                </div>
            </div>
        `;
    } catch (error) {
        // 如果16进制数据不是有效的 UTF-8 编码，会抛出错误
        document.getElementById('textResult').innerHTML = `<p class="error">转换失败: ${error.message}</p>`;
    }
});

// ========================================
// 3. 发送16进制数据到链上
// ========================================
/**
 * 发送交易到区块链
 * 功能：
 * - 可以发送 ETH 到指定地址
 * - 可以在交易中附加16进制数据
 * - 数据会永久存储在区块链上
 *
 * 交易流程：
 * 1. 构建交易对象（接收地址、金额、数据）
 * 2. 用户在 MetaMask 中确认并签名
 * 3. 将签名后的交易广播到区块链网络
 * 4. 等待矿工打包交易到区块中
 * 5. 交易被确认，获取交易收据
 */
document.getElementById('sendData').addEventListener('click', async () => {
    // 检查是否已连接钱包
    if (!signer) {
        alert('请先连接钱包!');
        return;
    }

    // 获取表单数据
    const recipient = document.getElementById('recipientAddress').value.trim();  // 接收地址
    const data = document.getElementById('dataToSend').value.trim();            // 要发送的16进制数据
    const amount = document.getElementById('ethAmount').value.trim();           // 发送的 ETH 数量

    // 验证接收地址
    if (!recipient) {
        alert('请输入接收地址');
        return;
    }

    // 使用 ethers.js 验证地址格式是否正确
    // 有效的以太坊地址：0x 开头 + 40位十六进制字符
    if (!ethers.isAddress(recipient)) {
        alert('接收地址格式不正确');
        return;
    }

    try {
        const resultDiv = document.getElementById('txResult');
        resultDiv.innerHTML = '<p>正在发送交易<span class="loading"></span></p>';

        // 确保数据有 0x 前缀
        // 如果用户没有输入数据，使用 '0x' (空数据)
        const hexData = data ? (data.startsWith('0x') ? data : '0x' + data) : '0x';

        // 构建交易对象
        const tx = {
            to: recipient,                              // 接收地址
            value: ethers.parseEther(amount || '0'),   // 发送的 ETH 数量（Wei 单位）
            data: hexData                               // 附加的16进制数据
        };
        // 说明：
        // - ethers.parseEther() 将 ETH 转换为 Wei（1 ETH = 10^18 Wei）
        // - 例如：parseEther('0.001') = 1000000000000000 Wei

        // 发送交易
        // 这会弹出 MetaMask 窗口，请求用户确认并签名
        const txResponse = await signer.sendTransaction(tx);
        // txResponse 包含：hash（交易哈希）、from、to、value 等信息
        // 注意：此时交易只是被发送，还未被确认

        // 显示交易已发送的状态
        resultDiv.innerHTML = `
            <div class="success">
                <div class="info-item">
                    <span class="info-label">状态:</span> 交易已发送，等待确认...
                </div>
                <div class="info-item">
                    <span class="info-label">交易哈希:</span>
                    <div class="tx-hash">${txResponse.hash}</div>
                </div>
            </div>
        `;

        // 等待交易被打包到区块中（等待确认）
        // wait() 方法会一直等待，直到交易被包含在区块中
        // 默认等待1个区块确认，可以传入参数指定确认数（如 wait(3) 等待3个确认）
        const receipt = await txResponse.wait();
        // receipt（交易收据）包含：
        // - blockNumber: 交易所在的区块号
        // - gasUsed: 实际消耗的 Gas
        // - status: 交易状态（1=成功, 0=失败）

        // 显示交易确认后的完整信息
        resultDiv.innerHTML = `
            <div class="success">
                <div class="info-item">
                    <span class="info-label">状态:</span> ✅ 交易已确认
                </div>
                <div class="info-item">
                    <span class="info-label">交易哈希:</span>
                    <div class="tx-hash">${receipt.hash}</div>
                </div>
                <div class="info-item">
                    <span class="info-label">区块号:</span> ${receipt.blockNumber}
                </div>
                <div class="info-item">
                    <span class="info-label">Gas 使用:</span> ${receipt.gasUsed.toString()}
                </div>
                <div class="info-item">
                    <span class="info-label">发送的数据:</span>
                    <div class="tx-data">${hexData}</div>
                </div>
            </div>
        `;
        // 说明：
        // - Gas 是以太坊网络的"燃料"，用于支付交易的计算成本
        // - 交易数据越多，消耗的 Gas 越多

    } catch (error) {
        // 可能的错误：
        // - 用户拒绝签名
        // - 余额不足
        // - Gas 不足
        // - 网络错误
        console.error('发送交易失败:', error);
        document.getElementById('txResult').innerHTML = `<p class="error">发送失败: ${error.message}</p>`;
    }
});

// ========================================
// 4. 查询交易数据
// ========================================
/**
 * 通过交易哈希查询交易详情
 * 功能：
 * - 查询交易的基本信息（发送者、接收者、金额等）
 * - 查询交易的确认状态
 * - 解码交易中的16进制数据
 *
 * 交易哈希（Transaction Hash）：
 * - 每笔交易的唯一标识符
 * - 格式：0x 开头的64位十六进制字符
 * - 例如：0x1234567890abcdef...
 */
document.getElementById('queryTx').addEventListener('click', async () => {
    // 查询交易不需要钱包签名，但需要 provider 来读取区块链数据
    if (!provider) {
        alert('请先连接钱包!');
        return;
    }

    // 获取用户输入的交易哈希
    const txHash = document.getElementById('txHash').value.trim();
    if (!txHash) {
        alert('请输入交易哈希');
        return;
    }

    try {
        const resultDiv = document.getElementById('queryResult');
        resultDiv.innerHTML = '<p>正在查询交易<span class="loading"></span></p>';

        // 查询交易信息
        // getTransaction() 返回交易的详细信息，但不包含确认状态
        const tx = await provider.getTransaction(txHash);
        if (!tx) {
            // 如果交易不存在或交易哈希错误
            resultDiv.innerHTML = '<p class="error">未找到该交易</p>';
            return;
        }
        // tx 对象包含：
        // - hash: 交易哈希
        // - from: 发送者地址
        // - to: 接收者地址（如果是合约创建交易，则为 null）
        // - value: 发送的 ETH 数量（Wei 单位）
        // - data: 交易附带的数据
        // - gasLimit、gasPrice 等

        // 查询交易收据（receipt）
        // 收据包含交易的执行结果，只有已确认的交易才有收据
        const receipt = await provider.getTransactionReceipt(txHash);
        // receipt 对象包含：
        // - status: 交易状态（1=成功, 0=失败）
        // - blockNumber: 交易所在区块号
        // - gasUsed: 实际消耗的 Gas
        // - logs: 事件日志（合约交互时会产生）

        // 尝试解码交易数据为文本
        let decodedData = '';
        if (tx.data && tx.data !== '0x') {
            try {
                // 尝试将16进制数据解码为 UTF-8 文本
                decodedData = ethers.toUtf8String(tx.data);
            } catch {
                // 如果解码失败（数据不是有效的 UTF-8），显示提示信息
                decodedData = '(无法解码为文本)';
            }
        }

        // 显示查询结果
        resultDiv.innerHTML = `
            <div class="success">
                <h3>交易信息</h3>
                <div class="info-item">
                    <span class="info-label">交易哈希:</span>
                    <div class="tx-hash">${tx.hash}</div>
                </div>
                <div class="info-item">
                    <span class="info-label">从:</span> ${tx.from}
                </div>
                <div class="info-item">
                    <span class="info-label">到:</span> ${tx.to || '(合约创建)'}
                </div>
                <div class="info-item">
                    <span class="info-label">金额:</span> ${ethers.formatEther(tx.value)} ETH
                </div>
                ${receipt ? `
                <div class="info-item">
                    <span class="info-label">状态:</span> ${receipt.status === 1 ? '✅ 成功' : '❌ 失败'}
                </div>
                <div class="info-item">
                    <span class="info-label">区块号:</span> ${receipt.blockNumber}
                </div>
                <div class="info-item">
                    <span class="info-label">Gas 使用:</span> ${receipt.gasUsed.toString()}
                </div>
                ` : '<div class="info-item"><span class="info-label">状态:</span> ⏳ 待确认</div>'}
                <div class="info-item">
                    <span class="info-label">16进制数据:</span>
                    <div class="tx-data">${tx.data}</div>
                </div>
                ${decodedData && decodedData !== '(无法解码为文本)' ? `
                <div class="info-item">
                    <span class="info-label">解码数据:</span>
                    <div class="tx-data">${decodedData}</div>
                </div>
                ` : ''}
            </div>
        `;
        // 说明：
        // - formatEther() 将 Wei 转换为 ETH（除以 10^18）
        // - 使用模板字符串 ${} 有条件地显示不同内容

    } catch (error) {
        // 可能的错误：
        // - 交易哈希格式错误
        // - 网络连接问题
        console.error('查询交易失败:', error);
        document.getElementById('queryResult').innerHTML = `<p class="error">查询失败: ${error.message}</p>`;
    }
});

// ========================================
// 5. 查看账户交易列表
// ========================================
/**
 * 获取账户的交易历史
 * 限制说明：
 * - 以太坊节点（RPC）不提供直接查询地址所有交易的 API
 * - 需要遍历所有区块来查找，效率极低
 * - 建议使用第三方服务（如 Etherscan API）获取完整交易历史
 *
 * 本功能：
 * - 显示账户基本信息（余额、交易次数）
 * - 提供 Etherscan 链接查看完整交易历史
 */
document.getElementById('getTxList').addEventListener('click', async () => {
    if (!provider) {
        alert('请先连接钱包!');
        return;
    }

    // 获取要查询的地址
    let address = document.getElementById('accountAddress').value.trim();
    if (!address) {
        // 如果用户没有输入地址，使用当前连接的钱包地址
        if (!userAddress) {
            alert('请先连接钱包或输入查询地址');
            return;
        }
        address = userAddress;
    }

    // 验证地址格式
    if (!ethers.isAddress(address)) {
        alert('地址格式不正确');
        return;
    }

    try {
        const resultDiv = document.getElementById('txListResult');
        resultDiv.innerHTML = '<p>正在获取交易列表<span class="loading"></span></p>';

        // 获取当前最新的区块号
        const latestBlock = await provider.getBlockNumber();
        // 定义要扫描的起始区块（这里设置为最近1000个区块）
        const startBlock = Math.max(0, latestBlock - 1000);

        let transactions = [];

        // ========================================
        // 重要提示：直接扫描区块来查找交易效率很低
        // ========================================
        // 原因：
        // 1. 每个区块可能有几百笔交易，需要逐个检查
        // 2. 扫描1000个区块可能需要几千次 API 调用
        // 3. 会导致页面卡顿和 RPC 节点限流
        //
        // 解决方案：
        // - 使用 Etherscan API（需要注册免费 API key）
        // - 使用 The Graph 等索引服务
        // - 使用专业的区块链数据提供商

        resultDiv.innerHTML = `<p>正在扫描区块 ${startBlock} 到 ${latestBlock}<span class="loading"></span></p>`;

        // 显示账户基本信息和 Etherscan 链接
        resultDiv.innerHTML = `
            <div class="info-item">
                <p><strong>提示:</strong> 完整的交易历史需要使用区块浏览器 API (如 Etherscan)。</p>
                <p>当前方法仅供演示，建议使用以下方式:</p>
                <ul style="margin-left: 20px; margin-top: 10px;">
                    <li>Sepolia 测试网: <a href="https://sepolia.etherscan.io/address/${address}" target="_blank">查看 Etherscan</a></li>
                    <li>Goerli 测试网: <a href="https://goerli.etherscan.io/address/${address}" target="_blank">查看 Etherscan</a></li>
                </ul>
            </div>
            <div class="info-item">
                <span class="info-label">查询地址:</span> ${address}
            </div>
            <div class="info-item">
                <span class="info-label">当前余额:</span> ${ethers.formatEther(await provider.getBalance(address))} ETH
            </div>
            <div class="info-item">
                <span class="info-label">交易计数:</span> ${await provider.getTransactionCount(address)}
            </div>
        `;
        // 说明：
        // - getBalance(address): 获取地址的 ETH 余额
        // - getTransactionCount(address): 获取地址发送的交易总数（也叫 nonce）

        // ========================================
        // 如果需要实现完整的交易列表，可以集成 Etherscan API
        // ========================================
        // 使用方法：
        // 1. 在 https://etherscan.io/apis 注册免费账号
        // 2. 获取 API Key
        // 3. 取消注释下面的代码并填入你的 API Key
        //
        // 示例代码:
        /*
        const apiKey = 'YOUR_ETHERSCAN_API_KEY';  // 替换为你的 API key
        const network = await provider.getNetwork();
        let apiUrl = '';

        // 根据不同网络使用不同的 API 端点
        if (network.chainId === 11155111n) { // Sepolia 测试网
            apiUrl = `https://api-sepolia.etherscan.io/api?module=account&action=txlist&address=${address}&startblock=0&endblock=99999999&sort=desc&apikey=${apiKey}`;
        }
        // 其他网络的 API 端点：
        // 主网：https://api.etherscan.io/api
        // Goerli：https://api-goerli.etherscan.io/api

        // 发送 HTTP 请求获取交易列表
        const response = await fetch(apiUrl);
        const data = await response.json();

        // 处理返回的数据
        if (data.status === '1' && data.result.length > 0) {
            let txHtml = '<h3>最近的交易:</h3>';
            // 只显示最近的10笔交易
            data.result.slice(0, 10).forEach(tx => {
                txHtml += `
                    <div class="tx-item">
                        <div><strong>哈希:</strong> <span class="tx-hash">${tx.hash}</span></div>
                        <div><strong>从:</strong> ${tx.from}</div>
                        <div><strong>到:</strong> ${tx.to}</div>
                        <div><strong>金额:</strong> ${ethers.formatEther(tx.value)} ETH</div>
                        <div><strong>时间:</strong> ${new Date(tx.timeStamp * 1000).toLocaleString()}</div>
                    </div>
                `;
            });
            resultDiv.innerHTML += txHtml;
        }
        */

    } catch (error) {
        console.error('获取交易列表失败:', error);
        document.getElementById('txListResult').innerHTML = `<p class="error">获取失败: ${error.message}</p>`;
    }
});

// ========================================
// 6. 网络切换功能
// ========================================
/**
 * 切换 MetaMask 的网络
 * 功能：
 * - 切换到用户选择的网络
 * - 如果 MetaMask 中不存在该网络，自动添加
 * - 主网切换时显示警告
 *
 * MetaMask API 方法：
 * - wallet_switchEthereumChain: 切换到已存在的网络
 * - wallet_addEthereumChain: 添加新网络到 MetaMask
 */
document.getElementById('switchNetwork').addEventListener('click', async () => {
    try {
        // 检查是否安装 MetaMask
        if (typeof window.ethereum === 'undefined') {
            alert('请安装 MetaMask!');
            return;
        }

        // 获取用户选择的网络 Chain ID
        const selectedChainId = document.getElementById('networkSelect').value;
        if (!selectedChainId) {
            alert('请选择要切换的网络');
            return;
        }

        // 从配置中获取对应的网络信息
        const networkConfig = NETWORKS[selectedChainId];
        if (!networkConfig) {
            alert('网络配置不存在');
            return;
        }

        // ========================================
        // 主网警告机制
        // ========================================
        // 主网使用真实的 ETH，需要特别提醒用户
        if (selectedChainId === '1') {
            const confirmed = confirm(
                '⚠️ 警告：你正在切换到以太坊主网！\n\n' +
                '主网交易需要真实的 ETH，请确保你知道自己在做什么。\n\n' +
                '建议使用测试网进行开发和测试。\n\n' +
                '确定要切换到主网吗？'
            );
            if (!confirmed) {
                // 用户取消切换
                return;
            }
        }

        try {
            // ========================================
            // 第一步：尝试切换到已存在的网络
            // ========================================
            // wallet_switchEthereumChain 只能切换到 MetaMask 中已存在的网络
            await window.ethereum.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: networkConfig.chainId }],  // 使用16进制的 chainId
            });

            alert(`✅ 已切换到 ${networkConfig.name}`);

            // 如果已连接钱包，刷新页面以更新 provider 和显示信息
            if (provider) {
                location.reload();
            }

        } catch (switchError) {
            // ========================================
            // 第二步：如果网络不存在，添加新网络
            // ========================================
            // 错误码 4902 表示 MetaMask 中不存在该网络
            if (switchError.code === 4902) {
                try {
                    // wallet_addEthereumChain 会弹出 MetaMask 窗口
                    // 请求用户确认添加新网络
                    await window.ethereum.request({
                        method: 'wallet_addEthereumChain',
                        params: [{
                            chainId: networkConfig.chainId,              // 链ID（16进制）
                            chainName: networkConfig.name,               // 网络名称
                            nativeCurrency: networkConfig.nativeCurrency,// 原生代币信息
                            rpcUrls: networkConfig.rpcUrls,             // RPC 节点地址
                            blockExplorerUrls: networkConfig.blockExplorerUrls  // 区块浏览器地址
                        }],
                    });
                    // 添加成功后会自动切换到新网络
                    alert(`✅ 已添加并切换到 ${networkConfig.name}`);

                    // 刷新页面
                    if (provider) {
                        location.reload();
                    }
                } catch (addError) {
                    // 用户拒绝添加或其他错误
                    console.error('添加网络失败:', addError);
                    alert('添加网络失败: ' + addError.message);
                }
            } else {
                // 其他错误（如用户拒绝切换）
                console.error('切换网络失败:', switchError);
                alert('切换网络失败: ' + switchError.message);
            }
        }

    } catch (error) {
        // 捕获外层错误
        console.error('切换网络时发生错误:', error);
        alert('切换网络失败: ' + error.message);
    }
});

// ========================================
// 代码结束
// ========================================
