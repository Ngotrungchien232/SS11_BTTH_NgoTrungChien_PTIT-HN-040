/**
 * @fileoverview Bộ Unit Test cho SocialNetworkService, tập trung vào chức năng likePost().
 * @module tests/SocialNetworkService.test
 * @version 1.0.0
 * @author Ngô Trung Chiến – PTIT-HN-040
 */

import { SocialNetworkService } from "../src/services/SocialNetworkService";
import { User, UserRole } from "../src/models/User";
import { Post } from "../models/Post";

describe("SocialNetworkService - Unit Test cho likePost()", () => {
  let service: SocialNetworkService;
  let user1: User;
  let user2: User;
  let user3: User;
  let admin: User;
  let post: Post;

  beforeEach(() => {
    // Khởi tạo service mới trước mỗi test case để tránh chia sẻ trạng thái
    service = new SocialNetworkService();

    // Thiết lập dữ liệu mock người dùng
    user1 = new User("u001", "Alice Nguyen", "alice@techcorp.com", UserRole.EMPLOYEE);
    user2 = new User("u002", "Bob Tran", "bob@techcorp.com", UserRole.EMPLOYEE);
    user3 = new User("u003", "Charlie Le", "charlie@techcorp.com", UserRole.EMPLOYEE);
    admin = new User("admin01", "Admin User", "admin@techcorp.com", UserRole.ADMIN);

    // Đăng ký người dùng vào hệ thống
    service.registerUser(user1);
    service.registerUser(user2);
    service.registerUser(user3);
    service.registerUser(admin);

    // u001 tạo một bài viết mới
    post = service.createPost("u001", "Chào mừng ngày hội văn hóa TechCorp!");
  });

  // ─────────────────────────────────────────────────────────────────────────
  // KỊCH BẢN 1: Like bài viết thành công
  // ─────────────────────────────────────────────────────────────────────────
  test("should_LikeSuccessfully_when_PostExistsAndUserIsNotBlocked", () => {
    // Arrange: u002 chuẩn bị like bài viết của u001 (không bị chặn)
    const actorId = "u002";
    const postId = post.id;

    // Act: Thực hiện like bài viết
    const result = service.likePost(actorId, postId);

    // Assert: Trả về true (thao tác LIKE) và số lượng like tăng lên 1
    expect(result).toBe(true);
    expect(post.getLikeCount()).toBe(1);
    expect(post.isLikedBy(actorId)).toBe(true);
  });

  // ─────────────────────────────────────────────────────────────────────────
  // KỊCH BẢN 2: Bỏ thích (Un-like) khi người dùng like lại bài viết đã thích
  // ─────────────────────────────────────────────────────────────────────────
  test("should_UnlikeSuccessfully_when_UserLikesAgain", () => {
    // Arrange: u002 đã like bài viết trước đó
    const actorId = "u002";
    const postId = post.id;
    service.likePost(actorId, postId); // Like lần 1 (thành công)
    expect(post.getLikeCount()).toBe(1);

    // Act: u002 click like lần 2 (thực hiện un-like)
    const result = service.likePost(actorId, postId);

    // Assert: Trả về false (thao tác UN-LIKE) và số lượng like giảm về 0
    expect(result).toBe(false);
    expect(post.getLikeCount()).toBe(0);
    expect(post.isLikedBy(actorId)).toBe(false);
  });

  // ─────────────────────────────────────────────────────────────────────────
  // KỊCH BẢN 3: Like bài viết đã bị xóa mềm (Soft Deleted)
  // ─────────────────────────────────────────────────────────────────────────
  test("should_ThrowError_when_PostIsSoftDeleted", () => {
    // Arrange: Tác giả xóa mềm bài viết trước khi u002 thực hiện like
    post.softDelete();
    const actorId = "u002";
    const postId = post.id;

    // Act & Assert: Thao tác like phải ném ra ngoại lệ báo lỗi
    expect(() => {
      service.likePost(actorId, postId);
    }).toThrow("đã bị xóa, không thể thực hiện like");
  });

  // ─────────────────────────────────────────────────────────────────────────
  // KỊCH BẢN 4: Người dùng bị chặn (Blocked) bởi tác giả bài viết
  // ─────────────────────────────────────────────────────────────────────────
  test("should_ThrowError_when_UserIsBlockedByPostAuthor", () => {
    // Arrange: Tác giả u001 chặn u002
    service.blockUser("u001", "u002");
    const actorId = "u002";
    const postId = post.id;

    // Act & Assert: u002 cố tình like bài viết của u001 -> phải bị từ chối
    expect(() => {
      service.likePost(actorId, postId);
    }).toThrow("bị chặn bởi tác giả bài viết");
  });

  // ─────────────────────────────────────────────────────────────────────────
  // KỊCH BẢN 5: Admin vẫn có thể like bài viết của người khác dù bị chặn
  // ─────────────────────────────────────────────────────────────────────────
  test("should_AllowAdminToLike_evenIfBlockedByPostAuthor_SinceAdminCannotBeBlocked", () => {
    // Arrange: u001 cố gắng chặn Admin (thao tác block trả về thất bại do RBAC)
    const blockResult = service.blockUser("u001", "admin01");
    expect(blockResult.success).toBe(false);

    // Act: Admin thực hiện like bài viết của u001
    const result = service.likePost("admin01", post.id);

    // Assert: Thao tác like của Admin thành công
    expect(result).toBe(true);
    expect(post.getLikeCount()).toBe(1);
    expect(post.isLikedBy("admin01")).toBe(true);
  });
});
