const mongoose = require('mongoose');

const todoSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, '할 일 제목은 필수입니다.'],
    trim: true,
    maxlength: [200, '제목은 200자 이하여야 합니다.']
  }
}, {
  timestamps: true // createdAt과 updatedAt 자동 생성
});

module.exports = mongoose.model('Todo', todoSchema);

