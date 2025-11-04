const express = require('express');
const router = express.Router();
const Todo = require('../models/Todo');

// 할일 목록 조회 라우터
router.get('/', async (req, res) => {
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

// 할일 생성 라우터
router.post('/', async (req, res) => {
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

// 할일 수정 라우터
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title } = req.body;

    // title 필드 검증
    if (!title) {
      return res.status(400).json({ 
        error: '할 일 제목(title)은 필수입니다.' 
      });
    }

    // 할일 찾기 및 수정
    const todo = await Todo.findByIdAndUpdate(
      id,
      { title },
      { new: true, runValidators: true }
    );

    // 할일이 존재하지 않는 경우
    if (!todo) {
      return res.status(404).json({ 
        error: '해당 할일을 찾을 수 없습니다.' 
      });
    }

    res.status(200).json({
      message: '할일이 성공적으로 수정되었습니다.',
      todo: todo
    });
  } catch (error) {
    console.error('할일 수정 오류:', error);
    
    // 잘못된 ID 형식인 경우
    if (error.name === 'CastError') {
      return res.status(400).json({ 
        error: '유효하지 않은 할일 ID입니다.' 
      });
    }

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

// 할일 삭제 라우터
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // 할일 찾기 및 삭제
    const todo = await Todo.findByIdAndDelete(id);

    // 할일이 존재하지 않는 경우
    if (!todo) {
      return res.status(404).json({ 
        error: '해당 할일을 찾을 수 없습니다.' 
      });
    }

    res.status(200).json({
      message: '할일이 성공적으로 삭제되었습니다.',
      todo: todo
    });
  } catch (error) {
    console.error('할일 삭제 오류:', error);
    
    // 잘못된 ID 형식인 경우
    if (error.name === 'CastError') {
      return res.status(400).json({ 
        error: '유효하지 않은 할일 ID입니다.' 
      });
    }

    res.status(500).json({ 
      error: '서버 오류가 발생했습니다.' 
    });
  }
});

module.exports = router;

