/**
 * @fileoverview Định nghĩa model User cho hệ thống Mạng xã hội nội bộ TechCorp.
 * @module models/User
 * @version 1.0.0
 * @author Ngô Trung Chiến – PTIT-HN-040
 */

/**
 * Enum xác định vai trò (Role) của người dùng trong hệ thống.
 * Dùng cho kiểm tra phân quyền (Role-based Access Control).
 */
export enum UserRole {
  /** Nhân viên thông thường – quyền hạn cơ bản */
  EMPLOYEE = "EMPLOYEE",
  /** Quản trị viên – có thể thực hiện các thao tác nâng cao */
  ADMIN = "ADMIN",
  /** Quản lý cấp cao – quyền cao nhất */
  MANAGER = "MANAGER",
}

/**
 * Đại diện cho một người dùng trong mạng xã hội nội bộ TechCorp.
 *
 * @example
 * ```typescript
 * const user = new User("u001", "Alice Nguyen", "alice@techcorp.com", UserRole.EMPLOYEE);
 * ```
 */
export class User {
  /** Mã định danh duy nhất của người dùng */
  readonly id: string;

  /** Họ và tên hiển thị */
  displayName: string;

  /** Địa chỉ email công ty */
  email: string;

  /** Vai trò trong hệ thống, ảnh hưởng đến phân quyền */
  role: UserRole;

  /** Thời điểm tạo tài khoản */
  readonly createdAt: Date;

  /**
   * Tập hợp ID các người dùng bị chặn.
   * Dùng Set<string> thay vì Array<string> để đảm bảo:
   * - Không trùng lặp entry
   * - Tìm kiếm O(1) thay vì O(n) với Array
   */
  private blockedUserIds: Set<string>;

  /**
   * Khởi tạo một người dùng mới.
   *
   * @param id          - Mã định danh duy nhất (UUID hoặc mã nhân viên).
   * @param displayName - Họ tên hiển thị.
   * @param email       - Email công ty (phải unique trong hệ thống).
   * @param role        - Vai trò mặc định là EMPLOYEE.
   * @throws {Error} Nếu id hoặc email rỗng.
   */
  constructor(
    id: string,
    displayName: string,
    email: string,
    role: UserRole = UserRole.EMPLOYEE
  ) {
    if (!id || id.trim() === "") {
      throw new Error("User ID không được để trống.");
    }
    if (!email || email.trim() === "") {
      throw new Error("Email người dùng không được để trống.");
    }

    this.id = id;
    this.displayName = displayName;
    this.email = email;
    this.role = role;
    this.createdAt = new Date();
    this.blockedUserIds = new Set<string>();
  }

  /**
   * Kiểm tra xem người dùng này có đang chặn một người dùng khác không.
   *
   * @param targetUserId - ID của người dùng cần kiểm tra.
   * @returns `true` nếu `targetUserId` đang bị chặn, ngược lại `false`.
   */
  isBlocking(targetUserId: string): boolean {
    return this.blockedUserIds.has(targetUserId);
  }

  /**
   * Thêm một người dùng vào danh sách bị chặn.
   * Chỉ dùng nội bộ thông qua SocialNetworkService để đảm bảo kiểm tra phân quyền.
   *
   * @param targetUserId - ID người dùng cần chặn.
   * @returns `true` nếu thêm thành công (chưa bị chặn trước đó), `false` nếu đã tồn tại.
   */
  addBlockedUser(targetUserId: string): boolean {
    if (this.blockedUserIds.has(targetUserId)) {
      return false; // Đã chặn rồi, không thêm lại
    }
    this.blockedUserIds.add(targetUserId);
    return true;
  }

  /**
   * Xóa một người dùng khỏi danh sách bị chặn (bỏ chặn).
   *
   * @param targetUserId - ID người dùng cần bỏ chặn.
   * @returns `true` nếu xóa thành công, `false` nếu người dùng đó chưa bị chặn.
   */
  removeBlockedUser(targetUserId: string): boolean {
    return this.blockedUserIds.delete(targetUserId);
  }

  /**
   * Trả về danh sách tất cả ID người dùng đang bị chặn (bản sao, không thể sửa trực tiếp).
   *
   * @returns Mảng các ID người dùng bị chặn.
   */
  getBlockedUserIds(): string[] {
    return Array.from(this.blockedUserIds);
  }

  /**
   * Biểu diễn đối tượng User dưới dạng chuỗi, dùng cho logging.
   *
   * @returns Chuỗi mô tả người dùng.
   */
  toString(): string {
    return `User(${this.id}, "${this.displayName}", ${this.role})`;
  }
}
