# API 数据格式示例

本文档展示了前端期望的 API 响应数据格式，供后端开发参考。

## 认证相关

### 用户注册
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "张三",
  "email": "zhangsan@example.com",
  "password": "password123"
}
```

**响应 (200)**
```json
{
  "message": "注册成功"
}
```

### 用户登录
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "zhangsan@example.com",
  "password": "password123"
}
```

**响应 (200)**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "1",
    "name": "张三",
    "email": "zhangsan@example.com"
  }
}
```

### 获取当前用户信息
```http
GET /api/auth/me
Authorization: Bearer <token>
```

**响应 (200)**
```json
{
  "id": "1",
  "name": "张三",
  "email": "zhangsan@example.com"
}
```

## 项目相关

### 获取项目列表
```http
GET /api/projects?category=education
```

**响应 (200)**
```json
[
  {
    "id": "1",
    "title": "山区儿童教育援助",
    "description": "为偏远山区儿童提供教育资源和学习机会，帮助他们获得更好的教育...",
    "image": "https://example.com/images/education.jpg",
    "targetAmount": 50000,
    "currentAmount": 25000,
    "donors": 150,
    "endDate": "2024-12-31T23:59:59Z",
    "category": "education",
    "organizer": "爱心教育基金会"
  },
  {
    "id": "2",
    "title": "医疗设备捐赠",
    "description": "为贫困地区医院捐赠急需的医疗设备，提高医疗服务质量...",
    "image": "https://example.com/images/health.jpg",
    "targetAmount": 100000,
    "currentAmount": 75000,
    "donors": 320,
    "endDate": "2024-11-30T23:59:59Z",
    "category": "health",
    "organizer": "健康中国基金会"
  }
]
```

### 获取项目详情
```http
GET /api/projects/1
```

**响应 (200)**
```json
{
  "id": "1",
  "title": "山区儿童教育援助",
  "description": "为偏远山区儿童提供教育资源和学习机会，帮助他们获得更好的教育。项目包括：1. 捐赠图书和学习用品 2. 建设图书馆和学习中心 3. 提供教师培训 4. 设立奖学金计划...",
  "image": "https://example.com/images/education.jpg",
  "targetAmount": 50000,
  "currentAmount": 25000,
  "donors": 150,
  "endDate": "2024-12-31T23:59:59Z",
  "category": "education",
  "organizer": "爱心教育基金会",
  "updates": [
    {
      "id": "1",
      "title": "项目启动",
      "content": "项目正式启动，开始接受捐赠...",
      "date": "2024-01-15T10:00:00Z"
    }
  ]
}
```

## 捐赠相关

### 创建捐赠
```http
POST /api/donations
Authorization: Bearer <token>
Content-Type: application/json

{
  "projectId": "1",
  "amount": 100,
  "message": "希望孩子们能获得更好的教育机会"
}
```

**响应 (200)**
```json
{
  "id": "1",
  "projectId": "1",
  "amount": 100,
  "message": "希望孩子们能获得更好的教育机会",
  "transactionHash": "0x1234567890abcdef...",
  "date": "2024-01-20T15:30:00Z"
}
```

### 获取用户捐赠记录
```http
GET /api/user/donations
Authorization: Bearer <token>
```

**响应 (200)**
```json
[
  {
    "id": "1",
    "projectId": "1",
    "projectTitle": "山区儿童教育援助",
    "amount": 100,
    "date": "2024-01-20T15:30:00Z",
    "transactionHash": "0x1234567890abcdef..."
  },
  {
    "id": "2",
    "projectId": "2",
    "projectTitle": "医疗设备捐赠",
    "amount": 200,
    "date": "2024-01-18T10:15:00Z",
    "transactionHash": "0xfedcba0987654321..."
  }
]
```

### 获取用户数字证书
```http
GET /api/user/certificates
Authorization: Bearer <token>
```

**响应 (200)**
```json
[
  {
    "id": "1",
    "projectId": "1",
    "projectTitle": "山区儿童教育援助",
    "amount": 100,
    "date": "2024-01-20T15:30:00Z",
    "certificateUrl": "https://example.com/certificates/1.pdf"
  },
  {
    "id": "2",
    "projectId": "2",
    "projectTitle": "医疗设备捐赠",
    "amount": 200,
    "date": "2024-01-18T10:15:00Z",
    "certificateUrl": "https://example.com/certificates/2.pdf"
  }
]
```

## 错误响应格式

### 认证错误 (401)
```json
{
  "error": "Unauthorized",
  "message": "无效的认证令牌"
}
```

### 验证错误 (400)
```json
{
  "error": "ValidationError",
  "message": "输入数据验证失败",
  "details": {
    "email": "邮箱格式不正确",
    "password": "密码长度至少6位"
  }
}
```

### 服务器错误 (500)
```json
{
  "error": "InternalServerError",
  "message": "服务器内部错误"
}
```

## 注意事项

1. **日期格式**: 所有日期都使用 ISO 8601 格式 (YYYY-MM-DDTHH:mm:ssZ)
2. **金额格式**: 金额以分为单位，前端会转换为元显示
3. **图片URL**: 图片URL应该是完整的可访问地址
4. **分页**: 列表接口支持分页参数 `page` 和 `limit`
5. **搜索**: 项目列表支持搜索参数 `search`
6. **排序**: 支持按 `amount`、`date`、`donors` 等字段排序

## 区块链集成

### 交易哈希
每个捐赠都应该包含区块链交易哈希，用于验证和追溯：
```json
{
  "transactionHash": "0x1234567890abcdef..."
}
```

### 数字证书
数字证书应该包含：
- 证书唯一标识
- 项目信息
- 捐赠金额
- 捐赠时间
- 可下载的证书文件URL







