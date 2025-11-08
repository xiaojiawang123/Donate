import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    // 检查环境变量
    const pinataToken = process.env.PINATA_JWT_TOKEN
    if (!pinataToken) {
      console.error('PINATA_JWT_TOKEN not found in environment variables')
      return NextResponse.json(
        { error: 'Pinata configuration missing' },
        { status: 500 }
      )
    }

    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      )
    }

    // 验证文件类型
    if (!file.type.startsWith('image/')) {
      return NextResponse.json(
        { error: 'Invalid file type. Only images are allowed.' },
        { status: 400 }
      )
    }

    // 验证文件大小 (最大 10MB)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 10MB.' },
        { status: 400 }
      )
    }

    // 将文件转换为 Buffer
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    // 创建 FormData 用于 Pinata API
    const pinataFormData = new FormData()
    pinataFormData.append('file', new Blob([buffer], { type: file.type }), file.name)

    console.log('Uploading to Pinata...')
    console.log('File name:', file.name)
    console.log('File size:', file.size)
    console.log('File type:', file.type)

    // 使用正确的 Pinata API 端点
    const pinataResponse = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${pinataToken}`,
      },
      body: pinataFormData
    })

    console.log('Pinata response status:', pinataResponse.status)

    if (!pinataResponse.ok) {
      const errorText = await pinataResponse.text()
      console.error('Pinata API error response:', errorText)
      
      // 尝试解析错误 JSON
      let errorMessage = 'Upload failed'
      try {
        const errorJson = JSON.parse(errorText)
        errorMessage = errorJson.error?.details || errorJson.error?.reason || errorMessage
      } catch (e) {
        errorMessage = errorText
      }
      
      throw new Error(`Pinata upload failed: ${errorMessage}`)
    }

    const result = await pinataResponse.json()
    console.log('Pinata upload success:', result)

    return NextResponse.json({
      success: true,
      cid: result.IpfsHash,
      url: `https://gateway.pinata.cloud/ipfs/${result.IpfsHash}`
    })

  } catch (error) {
    console.error('Pinata upload error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Upload failed' },
      { status: 500 }
    )
  }
}
