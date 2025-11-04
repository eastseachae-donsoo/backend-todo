const path = require('path');
const fs = require('fs');

// .env 파일 직접 읽기 및 파싱 (UTF-16 및 UTF-8 모두 지원)
const envPath = path.resolve(__dirname, '.env');
if (fs.existsSync(envPath)) {
  let envFile = '';
  const buffer = fs.readFileSync(envPath);
  
  // BOM 체크로 인코딩 결정
  // UTF-16 LE BOM: FF FE
  // UTF-16 BE BOM: FE FF
  // UTF-8 BOM: EF BB BF
  if (buffer.length >= 2 && buffer[0] === 0xFF && buffer[1] === 0xFE) {
    // UTF-16 LE
    envFile = buffer.toString('utf16le');
  } else if (buffer.length >= 2 && buffer[0] === 0xFE && buffer[1] === 0xFF) {
    // UTF-16 BE
    envFile = buffer.toString('utf16be');
  } else if (buffer.length >= 3 && buffer[0] === 0xEF && buffer[1] === 0xBB && buffer[2] === 0xBF) {
    // UTF-8 with BOM
    envFile = buffer.toString('utf8', 3);
  } else {
    // UTF-8 without BOM 또는 첫 바이트 체크로 UTF-16 판단
    // 첫 번째 바이트가 null이면 UTF-16일 가능성이 높음
    if (buffer.length > 0 && buffer[0] !== 0 && buffer[1] === 0) {
      // UTF-16 LE (null 바이트가 짝수 인덱스에 있음)
      envFile = buffer.toString('utf16le');
    } else {
      // UTF-8로 시도
      envFile = buffer.toString('utf8');
    }
  }
  
  // 줄바꿈 문자 정규화 및 파싱
  envFile = envFile.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  envFile.split('\n').forEach(line => {
    const trimmedLine = line.trim();
    // null 바이트 제거 (UTF-16에서 발생할 수 있음)
    const cleanLine = trimmedLine.replace(/\0/g, '');
    if (cleanLine && !cleanLine.startsWith('#')) {
      const equalIndex = cleanLine.indexOf('=');
      if (equalIndex > 0) {
        const key = cleanLine.substring(0, equalIndex).trim();
        const value = cleanLine.substring(equalIndex + 1).trim();
        if (key && value) {
          process.env[key] = value;
        }
      }
    }
  });
}

// dotenv도 시도
require('dotenv').config({ path: envPath });

// 환경변수 확인
console.log('환경변수 확인:', {
  MONGODB_URI: process.env.MONGODB_URI ? '설정됨' : '설정 안됨',
  NODE_ENV: process.env.NODE_ENV || 'development'
});

// 환경변수가 없으면 경고
if (!process.env.MONGODB_URI) {
  console.warn('경고: MONGODB_URI 환경변수가 설정되지 않았습니다. 기본값을 사용합니다.');
}

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const todoRouter = require('./routers/todos');
const Todo = require('./models/Todo');

const app = express();
const PORT = process.env.PORT || 5000;

// MongoDB 연결
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/todo-db';

console.log('사용할 MongoDB URI:', MONGODB_URI.substring(0, 30) + '...');

mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('연결 성공');
    
    // MongoDB 연결 성공 후 서버 시작
    app.listen(PORT, () => {
      console.log(`서버가 포트 ${PORT}번에서 실행 중입니다.`);
    });
  })
  .catch((error) => {
    console.error('MongoDB 연결 실패:', error);
    process.exit(1);
  });

// 기본 미들웨어
app.use(cors()); // CORS 설정
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 기본 라우트 (할일 목록 조회)
app.get('/', async (req, res) => {
  try {
    const todos = await Todo.find().sort({ createdAt: -1 });
    
    res.status(200).json({
      message: '할일 목록을 성공적으로 조회했습니다.',
      count: todos.length,
      todos: todos
    });
  } catch (error) {
    console.error('할일 조회 오류:', error);
    res.status(500).json({ 
      error: '서버 오류가 발생했습니다.' 
    });
  }
});

// 루트 경로 POST (할일 생성)
app.post('/', async (req, res) => {
  try {
    const { title } = req.body;

    // title 필드 검증
    if (!title) {
      return res.status(400).json({ 
        error: '할 일 제목(title)은 필수입니다.' 
      });
    }

    // 새 할일 생성
    const todo = new Todo({ title });
    const savedTodo = await todo.save();

    res.status(201).json({
      message: '할일이 성공적으로 생성되었습니다.',
      todo: savedTodo
    });
  } catch (error) {
    console.error('할일 생성 오류:', error);
    
    // Mongoose 검증 오류 처리
    if (error.name === 'ValidationError') {
      return res.status(400).json({ 
        error: Object.values(error.errors).map(e => e.message).join(', ') 
      });
    }

    res.status(500).json({ 
      error: '서버 오류가 발생했습니다.' 
    });
  }
});

// 할일 라우터
app.use('/api/todos', todoRouter);


