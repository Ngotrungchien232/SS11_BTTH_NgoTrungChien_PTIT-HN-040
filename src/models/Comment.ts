/**
 * @fileoverview Định nghĩa model Comment cho hệ thống Mạng xã hội nội bộ TechCorp.
 * @module models/Comment
 * @version 1.0.0
 * @author Ngô Trung Chiến – PTIT-HN-040
 */

/**
 * Đại diện cho một bình luận được đăng trên bài viết trong mạng xã hội nội bộ.
 *
 * @example
 * ```typescript
 * const comment = new Comment("c001", "u002", "Bài viết rất hay!");
 * ```
 */
export class Comment {
  /** Mã định danh duy nhất của bình luận */
  readonly id: string;

  /** ID người dùng đăng bình luận */
  readonly authorId: string;

  /** Nội dung bình luận */
  content: string;

  /** Thời điểm tạo bình luận (ISO 8601) */
  readonly createdAt: Date;

  /** Thời điểm chỉnh sửa gần nhất (undefined nếu chưa sửa) */
  updatedAt?: Date;

  /** Trạng thái bình luận: true nếu đã bị xóa mềm (soft delete) */
  isDeleted: boolean;

  /**
   * Khởi tạo một bình luận mới.
   *
   * @param id       - Mã định danh duy nhất.
   * @param authorId - ID người dùng tạo bình luận.
   * @param content  - Nội dung văn bản của bình luận.
   * @throws {Error} Nếu content rỗng hoặc chỉ có khoảng trắng.
   */
  constructor(id: string, authorId: string, content: string) {
    if (!content || content.trim() === "") {
      throw new Error("Nội dung bình luận không được để trống.");
    }
    if (!id || !authorId) {
      throw new Error("ID bình luận và ID tác giả không được để trống.");
    }

    this.id = id;
    this.authorId = authorId;
    this.content = content.trim();
    this.createdAt = new Date();
    this.isDeleted = false;
  }

  /**
   * Cập nhật nội dung bình luận và ghi lại thời điểm chỉnh sửa.
   *
   * @param newContent - Nội dung mới của bình luận.
   * @throws {Error} Nếu bình luận đã bị xóa hoặc nội dung mới rỗng.
   */
  updateContent(newContent: string): void {
    if (this.isDeleted) {
      throw new Error(`Bình luận [${this.id}] đã bị xóa, không thể chỉnh sửa.`);
    }
    if (!newContent || newContent.trim() === "") {
      throw new Error("Nội dung bình luận mới không được để trống.");
    }
    this.content = newContent.trim();
    this.updatedAt = new Date();
  }

  /**
   * Đánh dấu bình luận là đã xóa (soft delete – không xóa khỏi database).
   * Bình luận bị xóa sẽ không hiển thị trên UI nhưng vẫn lưu để kiểm toán.
   */
  softDelete(): void {
    this.isDeleted = true;
    this.updatedAt = new Date();
  }
}
