'use client'

import { useState, useEffect } from 'react'
import { AlertTriangle, CheckCircle, Wifi, WifiOff } from 'lucide-react'
import { ethers } from 'ethers'

export default function NetworkStatus() {
  const [isConnected, setIsConnected] = useState(false)
  const [networkName, setNetworkName] = useState('')
  const [isCorrectNetwork, setIsCorrectNetwork] = useState(false)

  useEffect(() => {
    checkNetwork()
    
    if (window.ethereum) {
      window.ethereum.on('chainChanged', () => {
        checkNetwork()
      })
      
      window.ethereum.on('accountsChanged', () => {
        checkNetwork()
      })
    }

    return () => {
      if (window.ethereum) {
        window.ethereum.removeListener('chainChanged', checkNetwork)
        window.ethereum.removeListener('accountsChanged', checkNetwork)
      }
    }
  }, [])

  const checkNetwork = async () => {
    try {
      if (!window.ethereum) {
        setIsConnected(false)
        return
      }

      const provider = new ethers.BrowserProvider(window.ethereum)
      const network = await provider.getNetwork()
      
      setIsConnected(true)
      setNetworkName(network.name)
      
      // Sepolia 测试网 chainId 是 11155111，使用 BigInt() 构造函数
      setIsCorrectNetwork(network.chainId === BigInt(11155111))
    } catch (error) {
      console.error('检查网络失败:', error)
      setIsConnected(false)
    }
  }

  const switchToSepolia = async () => {
    if (!window.ethereum) {
      console.error('MetaMask is not installed')
      return
    }

    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0xaa36a7' }], // Sepolia 的 chainId
      })
    } catch (error: any) {
      if (error.code === 4902) {
        // 网络不存在，添加网络
        try {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId: '0xaa36a7',
              chainName: 'Sepolia Test Network',
              rpcUrls: ['https://sepolia.infura.io/v3/'],
              nativeCurrency: {
                name: 'SepoliaETH',
                symbol: 'SepoliaETH',
                decimals: 18,
              },
              blockExplorerUrls: ['https://sepolia.etherscan.io/'],
            }],
          })
        } catch (addError) {
          console.error('添加网络失败:', addError)
        }
      }
    }
  }

  if (!isConnected) {
    return (
      <div className="network-status disconnected">
        <WifiOff className="w-4 h-4" />
        <span>未连接钱包</span>
      </div>
    )
  }

  if (!isCorrectNetwork) {
    return (
      <div className="network-status wrong-network">
        <AlertTriangle className="w-4 h-4" />
        <span>请切换到 Sepolia 测试网</span>
        <button onClick={switchToSepolia} className="switch-network-btn">
          切换网络
        </button>
      </div>
    )
  }

  return (
    <div className="network-status connected">
      <CheckCircle className="w-4 h-4" />
      <span>已连接到 {networkName}</span>
    </div>
  )
}
