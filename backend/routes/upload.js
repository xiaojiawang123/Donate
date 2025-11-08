const express = require('express')
const multer = require('multer')
const axios = require('axios')
const FormData = require('form-data')
const router = express.Router()

// 配置multer用于处理文件上传
const storage = multer.memoryStorage()
const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB限制
  },
  fileFilter: (req, file, cb) => {
    // 只允许图片文件
    if (file.mimetype.startsWith('image/')) {
      cb(null, true)
    } else {
      cb(new Error('只允许上传图片文件'), false)
    }
  }
})

// Pinata配置
const PINATA_JWT_TOKEN = process.env.PINATA_JWT_TOKEN || ''
const PINATA_GATEWAY = 'https://gateway.pinata.cloud'

// 检查Pinata配置
if (!PINATA_JWT_TOKEN) {
  console.warn('⚠️  Pinata JWT Token未配置！请设置环境变量 PINATA_JWT_TOKEN')
}

// 上传图片到IPFS (Pinata)
router.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    // 检查Pinata配置
    if (!PINATA_JWT_TOKEN) {
      console.error('❌ Pinata JWT Token未配置，无法上传图片')
      return res.status(500).json({ 
        error: '图片上传服务未配置',
        message: '请联系管理员配置Pinata JWT Token'
      })
    }

    if (!req.file) {
      return res.status(400).json({ error: '没有上传文件' })
    }

    // 创建FormData用于Pinata API
    const formData = new FormData()
    formData.append('file', req.file.buffer, {
      filename: req.file.originalname,
      contentType: req.file.mimetype
    })

    // 添加元数据
    const metadata = JSON.stringify({
      name: `report-evidence-${Date.now()}`,
      keyvalues: {
        type: 'report-evidence',
        uploadedAt: new Date().toISOString()
      }
    })
    formData.append('pinataMetadata', metadata)

    // 上传到Pinata（使用JWT Token）
    const pinataResponse = await axios.post(
      'https://api.pinata.cloud/pinning/pinFileToIPFS',
      formData,
      {
        headers: {
          'Authorization': `Bearer ${PINATA_JWT_TOKEN}`,
          'Content-Type': `multipart/form-data; boundary=${formData.getBoundary()}`,
        },
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
      }
    )

    if (pinataResponse.data && pinataResponse.data.IpfsHash) {
      const ipfsHash = pinataResponse.data.IpfsHash
      const ipfsUrl = `ipfs://${ipfsHash}`
      const gatewayUrl = `${PINATA_GATEWAY}/ipfs/${ipfsHash}`

      console.log('✅ 图片上传成功:', {
        originalName: req.file.originalname,
        ipfsHash,
        ipfsUrl,
        gatewayUrl
      })

      res.json({
        success: true,
        hash: ipfsHash,
        url: ipfsUrl,
        gatewayUrl: gatewayUrl,
        size: req.file.size,
        type: req.file.mimetype
      })
    } else {
      throw new Error('Pinata响应格式错误')
    }

  } catch (error) {
    console.error('❌ 图片上传失败:', error.message)
    console.error('错误详情:', error)
    
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: '文件大小超过10MB限制' })
    }
    
    if (error.message === '只允许上传图片文件') {
      return res.status(400).json({ error: '只允许上传图片文件' })
    }

    if (error.response) {
      console.error('Pinata API错误:', error.response.status, error.response.data)
      return res.status(500).json({ 
        error: '图片上传失败',
        details: error.response.data,
        status: error.response.status
      })
    }

    res.status(500).json({ 
      error: '图片上传失败',
      details: error.message 
    })
  }
})

// 批量上传图片
router.post('/api/upload/batch', upload.array('files', 5), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: '没有上传文件' })
    }

    const uploadResults = []
    
    for (const file of req.files) {
      try {
        const formData = new FormData()
        formData.append('file', file.buffer, {
          filename: file.originalname,
          contentType: file.mimetype
        })

        const metadata = JSON.stringify({
          name: `report-evidence-batch-${Date.now()}-${Math.random()}`,
          keyvalues: {
            type: 'report-evidence',
            uploadedAt: new Date().toISOString()
          }
        })
        formData.append('pinataMetadata', metadata)

        const pinataResponse = await axios.post(
          'https://api.pinata.cloud/pinning/pinFileToIPFS',
          formData,
          {
            headers: {
              'Content-Type': `multipart/form-data; boundary=${formData.getBoundary()}`,
              'Authorization': `Bearer ${PINATA_JWT_TOKEN}`,
            },
            maxContentLength: Infinity,
            maxBodyLength: Infinity,
          }
        )

        if (pinataResponse.data && pinataResponse.data.IpfsHash) {
          const ipfsHash = pinataResponse.data.IpfsHash
          uploadResults.push({
            success: true,
            originalName: file.originalname,
            hash: ipfsHash,
            url: `ipfs://${ipfsHash}`,
            gatewayUrl: `${PINATA_GATEWAY}/ipfs/${ipfsHash}`,
            size: file.size,
            type: file.mimetype
          })
        }
      } catch (fileError) {
        console.error(`文件 ${file.originalname} 上传失败:`, fileError.message)
        uploadResults.push({
          success: false,
          originalName: file.originalname,
          error: fileError.message
        })
      }
    }

    const successCount = uploadResults.filter(r => r.success).length
    console.log(`✅ 批量上传完成: ${successCount}/${req.files.length} 成功`)

    res.json({
      success: true,
      results: uploadResults,
      summary: {
        total: req.files.length,
        successful: successCount,
        failed: req.files.length - successCount
      }
    })

  } catch (error) {
    console.error('❌ 批量上传失败:', error.message)
    res.status(500).json({ 
      error: '批量上传失败',
      details: error.message 
    })
  }
})

module.exports = router
