/**
 * @fileoverview Service xử lý nghiệp vụ chính cho Mạng xã hội nội bộ TechCorp.
 * Bao gồm quản lý bài viết, tương tác (like/comment) và chặn người dùng.
 * @module services/SocialNetworkService
 * @version 1.0.0
 * @author Ngô Trung Chiến – PTIT-HN-040
 */

import { Post } from "../models/Post";
import { User, UserRole } from "../models/User";
import { Comment } from "../models/Comment";

/**
 * Kết quả trả về của thao tác blockUser, dùng để thông báo chi tiết cho caller.
 */
export interface BlockResult {
  /** true nếu thao tác block thành công */
  success: boolean;
  /** Thông điệp mô tả kết quả */
  message: string;
  /** true nếu là block mới, false nếu là unblock */
  isNewBlock?: boolean;
}

/**
 * Service trung tâm xử lý toàn bộ nghiệp vụ của mạng xã hội nội bộ TechCorp.
 *
 * <p>Đây là lớp Facade, che giấu sự phức tạp của các model phía dưới và
 * thực thi các quy tắc nghiệp vụ (Business Rules) tập trung tại một nơi,
 * bao gồm kiểm tra phân quyền (RBAC) và xác thực dữ liệu đầu vào.</p>
 *
 * @example
 * ```typescript
 * const service = new SocialNetworkService();
 * const user = new User("u001", "Alice", "alice@techcorp.com");
 * service.registerUser(user);
 * const post = service.createPost("u001", "Xin chào TechCorp!");
 * service.likePost("u002", post.id);
 * ```
 */
export class SocialNetworkService {
  /** Kho lưu trữ người dùng – Map<userId, User> để truy xuất O(1) */
  private users: Map<string, User> = new Map();

  /** Kho lưu trữ bài viết – Map<postId, Post> để truy xuất O(1) */
  private posts: Map<string, Post> = new Map();

  /** Bộ đếm dùng để sinh ID tự động (dùng cho môi trường dev/test) */
  private idCounter: number = 1;

  // ─────────────────────────────────────────────────────────────────────────
  // USER MANAGEMENT
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Đăng ký một người dùng mới vào hệ thống.
   *
   * @param user - Đối tượng User cần đăng ký.
   * @throws {Error} Nếu user ID đã tồn tại trong hệ thống.
   */
  registerUser(user: User): void {
    if (this.users.has(user.id)) {
      throw new Error(`User ID [${user.id}] đã tồn tại trong hệ thống.`);
    }
    this.users.set(user.id, user);
  }

  /**
   * Tìm kiếm người dùng theo ID.
   *
   * @param userId - ID người dùng cần tìm.
   * @returns Đối tượng User nếu tìm thấy.
   * @throws {Error} Nếu không tìm thấy người dùng.
   */
  private getUserOrThrow(userId: string): User {
    const user = this.users.get(userId);
    if (!user) {
      throw new Error(`Không tìm thấy người dùng với ID [${userId}].`);
    }
    return user;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // POST MANAGEMENT
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Tạo một bài viết mới và lưu vào hệ thống.
   *
   * @param authorId - ID người dùng đăng bài (phải tồn tại trong hệ thống).
   * @param content  - Nội dung bài viết.
   * @returns Bài viết mới vừa được tạo.
   * @throws {Error} Nếu authorId không tồn tại hoặc content rỗng.
   */
  createPost(authorId: string, content: string): Post {
    // Xác minh người dùng tồn tại trước khi tạo bài
    this.getUserOrThrow(authorId);

    const postId = `post_${this.idCounter++}`;
    const post = new Post(postId, authorId, content);
    this.posts.set(postId, post);

    console.log(`[INFO] Bài viết [${postId}] được tạo bởi User [${authorId}].`);
    return post;
  }

  /**
   * Lấy danh sách tất cả bài viết chưa bị xóa, sắp xếp theo thời gian mới nhất.
   *
   * @returns Mảng các Post đang hiển thị, sắp xếp giảm dần theo createdAt.
   */
  getFeed(): Post[] {
    return Array.from(this.posts.values())
      .filter((p) => !p.isDeleted)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  // ─────────────────────────────────────────────────────────────────────────
  // LIKE / UNLIKE
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Thực hiện toggle like/unlike một bài viết.
   *
   * <p>Quy tắc nghiệp vụ:</p>
   * <ul>
   *   <li>Người dùng bị chặn bởi tác giả bài viết không thể like.</li>
   *   <li>Nếu đã like → bỏ like (unlike). Nếu chưa like → thêm like.</li>
   *   <li>Tác giả bài viết có thể like bài của chính mình.</li>
   * </ul>
   *
   * @param actorId - ID người dùng thực hiện like/unlike.
   * @param postId  - ID bài viết cần like/unlike.
   * @returns `true` nếu thao tác là LIKE, `false` nếu là UN-LIKE.
   * @throws {Error} Nếu actor hoặc post không tồn tại.
   * @throws {Error} Nếu bài viết đã bị xóa.
   * @throws {Error} Nếu người dùng bị chặn bởi tác giả bài viết.
   */
  likePost(actorId: string, postId: string): boolean {
    const actor = this.getUserOrThrow(actorId);
    const post = this.posts.get(postId);

    if (!post) {
      throw new Error(`Không tìm thấy bài viết với ID [${postId}].`);
    }
    if (post.isDeleted) {
      throw new Error(
        `Bài viết [${postId}] đã bị xóa, không thể thực hiện like.`
      );
    }

    // Kiểm tra: tác giả bài viết có chặn người dùng đang like không?
    const postAuthor = this.users.get(post.authorId);
    if (postAuthor && postAuthor.isBlocking(actorId)) {
      throw new Error(
        `Người dùng [${actorId}] bị chặn bởi tác giả bài viết [${post.authorId}], không thể like.`
      );
    }

    const isLiked = post.likePost(actorId);
    const action = isLiked ? "LIKE" : "UNLIKE";
    console.log(`[INFO] User [${actorId}] thực hiện ${action} bài viết [${postId}]. Tổng: ${post.getLikeCount()} like.`);

    return isLiked;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // COMMENT
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Thêm một bình luận vào bài viết.
   *
   * <p>Luồng xử lý khi người dùng bình luận:</p>
   * <ol>
   *   <li>Xác thực actor (người bình luận) và post tồn tại.</li>
   *   <li>Kiểm tra bài viết chưa bị xóa.</li>
   *   <li>Kiểm tra người bình luận không bị tác giả chặn.</li>
   *   <li>Tạo đối tượng Comment mới với ID tự động.</li>
   *   <li>Gắn Comment vào Post, cập nhật bộ nhớ.</li>
   *   <li>Trả về Comment vừa tạo để caller có thể sử dụng.</li>
   * </ol>
   *
   * @param actorId - ID người dùng đăng bình luận.
   * @param postId  - ID bài viết cần bình luận.
   * @param content - Nội dung bình luận.
   * @returns Đối tượng Comment vừa được tạo và thêm vào bài viết.
   * @throws {Error} Nếu actor bị tác giả bài viết chặn.
   * @throws {Error} Nếu bài viết đã bị xóa hoặc không tồn tại.
   */
  addComment(actorId: string, postId: string, content: string): Comment {
    // Bước 1: Xác thực actor và post tồn tại
    this.getUserOrThrow(actorId);
    const post = this.posts.get(postId);

    if (!post) {
      throw new Error(`Không tìm thấy bài viết với ID [${postId}].`);
    }

    // Bước 2: Kiểm tra bài viết chưa bị xóa
    if (post.isDeleted) {
      throw new Error(
        `Bài viết [${postId}] đã bị xóa, không thể thêm bình luận.`
      );
    }

    // Bước 3: Kiểm tra người bình luận không bị tác giả chặn
    const postAuthor = this.users.get(post.authorId);
    if (postAuthor && postAuthor.isBlocking(actorId)) {
      throw new Error(
        `Người dùng [${actorId}] bị chặn bởi tác giả [${post.authorId}], không thể bình luận.`
      );
    }

    // Bước 4: Tạo Comment mới với ID sinh tự động
    const commentId = `comment_${this.idCounter++}`;
    const comment = new Comment(commentId, actorId, content);

    // Bước 5: Gắn Comment vào Post
    post.addComment(comment);

    console.log(
      `[INFO] User [${actorId}] bình luận vào bài viết [${postId}]. ` +
      `Comment ID: [${commentId}]. Tổng: ${post.getCommentCount()} bình luận.`
    );

    // Bước 6: Trả về Comment vừa tạo
    return comment;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // BLOCK USER – REFACTORED với RBAC & Set-based lookup
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Chặn hoặc bỏ chặn một người dùng khác (toggle).
   *
   * <p><strong>Cải tiến so với phiên bản gốc:</strong></p>
   * <ul>
   *   <li><strong>Hiệu suất:</strong> Danh sách blocked dùng {@code Set<string>} thay vì
   *       {@code Array<string>} → kiểm tra tồn tại O(1) thay vì O(n).</li>
   *   <li><strong>Bảo mật RBAC:</strong> Admin/Manager KHÔNG thể bị chặn bởi nhân viên
   *       thông thường để đảm bảo khả năng quản trị hệ thống.</li>
   *   <li><strong>Tự chặn:</strong> Từ chối nếu actorId == targetId.</li>
   * </ul>
   *
   * @param actorId  - ID người dùng thực hiện chặn.
   * @param targetId - ID người dùng bị chặn.
   * @returns Đối tượng {@link BlockResult} mô tả kết quả chi tiết.
   * @throws {Error} Nếu actor hoặc target không tồn tại.
   * @throws {Error} Nếu người dùng cố tự chặn chính mình.
   */
  blockUser(actorId: string, targetId: string): BlockResult {
    // Xác thực cả hai người dùng tồn tại
    const actor = this.getUserOrThrow(actorId);
    const target = this.getUserOrThrow(targetId);

    // Kiểm tra bảo mật: không được tự chặn chính mình
    if (actorId === targetId) {
      throw new Error("Người dùng không thể tự chặn chính mình.");
    }

    // Kiểm tra RBAC: Nhân viên thường (EMPLOYEE) không thể chặn Admin/Manager
    // để bảo đảm Admin luôn có thể giám sát và quản trị hệ thống.
    if (
      actor.role === UserRole.EMPLOYEE &&
      (target.role === UserRole.ADMIN || target.role === UserRole.MANAGER)
    ) {
      return {
        success: false,
        message: `Nhân viên không có quyền chặn ${target.role}. Hãy liên hệ bộ phận HR nếu cần hỗ trợ.`,
      };
    }

    // Toggle block/unblock – Set.has() và Set.add()/delete() đều là O(1)
    if (actor.isBlocking(targetId)) {
      // Đã chặn → bỏ chặn
      actor.removeBlockedUser(targetId);
      console.log(`[INFO] User [${actorId}] đã BỎ CHẶN User [${targetId}].`);
      return {
        success: true,
        message: `Đã bỏ chặn người dùng "${target.displayName}".`,
        isNewBlock: false,
      };
    } else {
      // Chưa chặn → thực hiện chặn
      actor.addBlockedUser(targetId);
      console.log(`[INFO] User [${actorId}] đã CHẶN User [${targetId}].`);
      return {
        success: true,
        message: `Đã chặn người dùng "${target.displayName}". Họ sẽ không thể tương tác với bài viết của bạn.`,
        isNewBlock: true,
      };
    }
  }

  /**
   * Lấy thông tin một bài viết theo ID.
   *
   * @param postId - ID bài viết cần lấy.
   * @returns Đối tượng Post hoặc undefined nếu không tìm thấy.
   */
  getPostById(postId: string): Post | undefined {
    return this.posts.get(postId);
  }

  /**
   * Trả về số lượng người dùng đã đăng ký trong hệ thống.
   *
   * @returns Số nguyên không âm.
   */
  getUserCount(): number {
    return this.users.size;
  }

  /**
   * Trả về số lượng bài viết (bao gồm cả đã xóa) trong hệ thống.
   *
   * @returns Số nguyên không âm.
   */
  getPostCount(): number {
    return this.posts.size;
  }
}
