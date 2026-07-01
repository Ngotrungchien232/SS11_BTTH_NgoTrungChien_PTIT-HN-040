/**
 * @fileoverview Định nghĩa model Post cho hệ thống Mạng xã hội nội bộ TechCorp.
 * @module models/Post
 * @version 1.0.0
 * @author Ngô Trung Chiến – PTIT-HN-040
 */

import { Comment } from "./Comment";

/**
 * Đại diện cho một bài đăng (status/post) trong mạng xã hội nội bộ TechCorp.
 *
 * <p>Bài viết bao gồm nội dung, thông tin tác giả, danh sách likes và comments.
 * Likes được lưu bằng Set để đảm bảo mỗi người dùng chỉ like một lần.</p>
 *
 * @example
 * ```typescript
 * const post = new Post("p001", "u001", "Chào mừng mọi người đến với TechCorp!");
 * post.likePost("u002"); // Alice like bài viết
 * post.addComment(new Comment("c001", "u003", "Rất vui được làm việc cùng!"));
 * ```
 */
export class Post {
  /** Mã định danh duy nhất của bài viết */
  readonly id: string;

  /** ID người dùng đăng bài */
  readonly authorId: string;

  /** Nội dung bài viết */
  content: string;

  /** Thời điểm đăng bài (ISO 8601) */
  readonly createdAt: Date;

  /** Thời điểm chỉnh sửa gần nhất */
  updatedAt?: Date;

  /**
   * Tập hợp ID người dùng đã like bài viết.
   * Dùng Set<string> thay vì Array<string> để:
   * - Đảm bảo mỗi user chỉ like một lần (không trùng lặp).
   * - Kiểm tra like/unlike đạt O(1) thay vì O(n).
   */
  private likedByUserIds: Set<string>;

  /** Danh sách bình luận theo thứ tự thời gian */
  private comments: Comment[];

  /** Trạng thái bài viết: true nếu đã bị xóa mềm */
  isDeleted: boolean;

  /**
   * Khởi tạo một bài viết mới.
   *
   * @param id       - Mã định danh duy nhất của bài viết.
   * @param authorId - ID người dùng tạo bài viết.
   * @param content  - Nội dung văn bản của bài viết.
   * @throws {Error} Nếu id, authorId rỗng, hoặc content rỗng/chỉ có khoảng trắng.
   */
  constructor(id: string, authorId: string, content: string) {
    if (!id || id.trim() === "") {
      throw new Error("Post ID không được để trống.");
    }
    if (!authorId || authorId.trim() === "") {
      throw new Error("Author ID không được để trống.");
    }
    if (!content || content.trim() === "") {
      throw new Error("Nội dung bài viết không được để trống.");
    }

    this.id = id;
    this.authorId = authorId;
    this.content = content.trim();
    this.createdAt = new Date();
    this.likedByUserIds = new Set<string>();
    this.comments = [];
    this.isDeleted = false;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // LIKE MANAGEMENT
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Toggle like/unlike bài viết cho một người dùng.
   *
   * <p>Nếu người dùng chưa like → thêm like (return true).
   * Nếu người dùng đã like → bỏ like/unlike (return false).</p>
   *
   * @param userId - ID người dùng thực hiện like/unlike.
   * @returns `true` nếu thao tác là LIKE, `false` nếu là UN-LIKE.
   * @throws {Error} Nếu bài viết đã bị xóa.
   * @throws {Error} Nếu userId rỗng.
   */
  likePost(userId: string): boolean {
    if (this.isDeleted) {
      throw new Error(
        `Bài viết [${this.id}] đã bị xóa, không thể thực hiện like.`
      );
    }
    if (!userId || userId.trim() === "") {
      throw new Error("User ID không hợp lệ khi thực hiện like.");
    }

    if (this.likedByUserIds.has(userId)) {
      // Đã like trước đó → thực hiện UN-LIKE
      this.likedByUserIds.delete(userId);
      return false;
    } else {
      // Chưa like → thực hiện LIKE
      this.likedByUserIds.add(userId);
      return true;
    }
  }

  /**
   * Kiểm tra xem một người dùng đã like bài viết này chưa.
   *
   * @param userId - ID người dùng cần kiểm tra.
   * @returns `true` nếu người dùng đã like, ngược lại `false`.
   */
  isLikedBy(userId: string): boolean {
    return this.likedByUserIds.has(userId);
  }

  /**
   * Trả về tổng số lượt like hiện tại.
   *
   * @returns Số nguyên không âm biểu thị tổng số like.
   */
  getLikeCount(): number {
    return this.likedByUserIds.size;
  }

  /**
   * Trả về danh sách ID người dùng đã like (bản sao – không thể sửa trực tiếp).
   *
   * @returns Mảng các User ID đã like bài viết.
   */
  getLikedUserIds(): string[] {
    return Array.from(this.likedByUserIds);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // COMMENT MANAGEMENT
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Thêm một bình luận vào bài viết.
   *
   * @param comment - Đối tượng Comment cần thêm vào bài viết.
   * @throws {Error} Nếu bài viết đã bị xóa.
   * @throws {Error} Nếu đối tượng comment không hợp lệ hoặc đã bị xóa.
   */
  addComment(comment: Comment): void {
    if (this.isDeleted) {
      throw new Error(
        `Bài viết [${this.id}] đã bị xóa, không thể thêm bình luận.`
      );
    }
    if (!comment) {
      throw new Error("Đối tượng Comment không hợp lệ (null/undefined).");
    }
    if (comment.isDeleted) {
      throw new Error("Không thể thêm một bình luận đã bị xóa vào bài viết.");
    }

    this.comments.push(comment);
  }

  /**
   * Lấy danh sách tất cả bình luận đang hiển thị (chưa bị xóa).
   *
   * @returns Mảng các Comment theo thứ tự thời gian đăng, bỏ qua bình luận đã xóa.
   */
  getActiveComments(): Comment[] {
    return this.comments.filter((c) => !c.isDeleted);
  }

  /**
   * Lấy toàn bộ bình luận (bao gồm cả đã xóa – dùng cho kiểm toán nội bộ).
   *
   * @returns Toàn bộ mảng Comment (bản sao).
   */
  getAllComments(): Comment[] {
    return [...this.comments];
  }

  /**
   * Trả về số lượng bình luận đang hiển thị.
   *
   * @returns Số nguyên không âm.
   */
  getCommentCount(): number {
    return this.getActiveComments().length;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // POST MANAGEMENT
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Cập nhật nội dung bài viết và ghi lại thời điểm chỉnh sửa.
   *
   * @param newContent - Nội dung mới của bài viết.
   * @throws {Error} Nếu bài viết đã bị xóa hoặc nội dung mới rỗng.
   */
  updateContent(newContent: string): void {
    if (this.isDeleted) {
      throw new Error(`Bài viết [${this.id}] đã bị xóa, không thể chỉnh sửa.`);
    }
    if (!newContent || newContent.trim() === "") {
      throw new Error("Nội dung bài viết mới không được để trống.");
    }
    this.content = newContent.trim();
    this.updatedAt = new Date();
  }

  /**
   * Đánh dấu bài viết là đã xóa (soft delete).
   * Sau khi xóa, bài viết không thể nhận like hoặc comment mới.
   */
  softDelete(): void {
    this.isDeleted = true;
    this.updatedAt = new Date();
  }

  /**
   * Biểu diễn đối tượng Post dưới dạng chuỗi, dùng cho logging và debug.
   *
   * @returns Chuỗi mô tả bài viết gồm ID, tác giả và số like/comment.
   */
  toString(): string {
    return `Post(${this.id}, author=${this.authorId}, likes=${this.getLikeCount()}, comments=${this.getCommentCount()})`;
  }
}
