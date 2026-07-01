# GIẢI THÍCH LUỒNG XỬ LÝ NGHIỆP VỤ BÌNH LUẬN (COMMENT FLOW EXPLANATION)

---

## 1. Nghiệp vụ: Người dùng bình luận vào bài viết

Khi một nhân viên trong hệ thống thực hiện viết và gửi bình luận vào bài viết của đồng nghiệp, hệ thống sẽ thực hiện một luồng xử lý khép kín để xác thực tính hợp lệ, bảo mật, và cập nhật dữ liệu đồng bộ.

Dưới đây là sơ đồ tuần tự (Sequence Diagram) mô tả chi tiết cách thức các component tương tác với nhau:

```mermaid
sequenceDiagram
    autonumber
    actor User as Người dùng bình luận (Actor)
    participant Service as SocialNetworkService
    participant DB as User & Post Store (In-Memory Map)
    participant PostObj as Đối tượng Post (Entity)
    participant CommentObj as Đối tượng Comment (Entity)

    User->>Service: addComment(actorId, postId, content)
    
    rect rgb(240, 248, 255)
        Note over Service: [BƯỚC 1: XÁC THỰC THÔNG TIN]
        Service->>DB: Tìm kiếm User theo actorId
        DB-->>Service: Đối tượng User (hoặc throw Error nếu không thấy)
        Service->>DB: Tìm kiếm Post theo postId
        DB-->>Service: Đối tượng Post (hoặc throw Error nếu không thấy)
    end

    rect rgb(255, 240, 245)
        Note over Service: [BƯỚC 2: KIỂM TRA BẢO MẬT & TRẠNG THÁI]
        Service->>PostObj: Kiểm tra post.isDeleted?
        PostObj-->>Service: Trạng thái bài viết (throw Error nếu đã xóa)
        
        Service->>DB: Tìm kiếm tác giả bài viết (postAuthorId)
        DB-->>Service: Đối tượng Tác giả (postAuthor)
        Service->>DB: postAuthor.isBlocking(actorId)?
        DB-->>Service: true/false (nếu true -> throw Error chặn bình luận)
    end

    rect rgb(240, 255, 240)
        Note over Service: [BƯỚC 3: TẠO MỚI & LIÊN KẾT DỮ LIỆU]
        Service->>CommentObj: Khởi tạo: new Comment(commentId, actorId, content)
        CommentObj-->>Service: Đối tượng Comment hợp lệ
        Service->>PostObj: post.addComment(comment)
        Note over PostObj: Thêm comment vào danh sách private comments[]
    end

    Service-->>User: Trả về đối tượng Comment vừa tạo (Thành công)
```

---

## 2. Chi tiết các bước cập nhật dữ liệu trong hệ thống

### Bước 1: Tiếp nhận Request và Xác thực thông tin thực thể
- Phương thức `addComment(actorId, postId, content)` của lớp `SocialNetworkService` nhận 3 tham số.
- Đầu tiên, hệ thống thực hiện tra cứu `actorId` trong danh sách người dùng (`users: Map<string, User>`). Nếu người dùng không tồn tại, hệ thống lập tức ném ra lỗi `IllegalArgumentException` để tránh việc bình luận nặc danh hoặc giả mạo.
- Kế tiếp, hệ thống tìm kiếm bài viết theo `postId` trong `posts: Map<string, Post>`. Nếu không tồn tại bài viết, tiến trình bị ngắt ngay lập tức.

### Bước 2: Kiểm tra các quy tắc ràng buộc (Business Constraints)
- **Kiểm tra trạng thái bài viết:** Kiểm tra thuộc tính `post.isDeleted`. Nếu bài viết đã bị xóa mềm (`isDeleted = true`), hệ thống từ chối nhận bình luận mới và ném ra ngoại lệ.
- **Kiểm tra mối quan hệ chặn (Block Relationship):** Hệ thống lấy thông tin tác giả của bài viết (`postAuthorId`). Truy vấn phương thức `postAuthor.isBlocking(actorId)` để kiểm tra xem tác giả bài viết có chặn người bình luận này hay không. Nếu có, giao dịch bị từ chối kèm thông báo lỗi `"Người dùng bị chặn bởi tác giả bài viết, không thể bình luận"`. Điều này đảm bảo tính riêng tư và chống làm phiền.

### Bước 3: Khởi tạo và ghi nhận bình luận mới
- Hệ thống sinh mã định danh tự động cho bình luận mới (ví dụ: `comment_1`, `comment_2`).
- Một đối tượng `Comment` mới được khởi tạo bằng từ khóa `new Comment(commentId, actorId, content)`. Tại constructor của `Comment`, nội dung bình luận (`content`) sẽ được loại bỏ khoảng trắng dư thừa (`trim()`) và kiểm tra độ dài. Nếu nội dung rỗng, constructor sẽ throw Exception.
- Ngày tạo bình luận `createdAt` được tự động ghi nhận là thời gian hiện tại của hệ thống.

### Bước 4: Liên kết cấu trúc dữ liệu và cập nhật In-Memory State
- Đối tượng `Comment` được đưa vào danh sách bình luận riêng tư `comments` (kiểu dữ liệu `Array`) nằm trong thực thể `Post` thông qua phương thức `post.addComment(comment)`.
- Việc liên kết này giúp duy trì tính toàn vẹn dữ liệu: bình luận luôn thuộc về một bài viết cụ thể và có thứ tự thời gian rõ ràng.
- Toàn bộ quá trình diễn ra trên RAM (In-Memory Map) cho tốc độ xử lý tối ưu trước khi được trả về cho Client để cập nhật giao diện người dùng (UI).
