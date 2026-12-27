var replyTo = 0;

function postMatches(post, keyword) {
  if (keyword === '') {
    return true;
  }
  var key = keyword.toLowerCase();
  if (containsText(post.title.toLowerCase(), key)) {
    return true;
  }
  if (containsText(post.content.toLowerCase(), key)) {
    return true;
  }
  if (containsText(post.tags.toLowerCase(), key)) {
    return true;
  }
  return false;
}

function renderReactionButtons(targetType, targetId, parent) {
  var likes = countReactions(targetType, targetId, 'like');
  var dislikes = countReactions(targetType, targetId, 'dislike');

  var likeButton = createEl('button', 'btn btn-light btn-small', 'Thích (' + likes + ')');
  likeButton.type = 'button';
  likeButton.setAttribute('onclick', 'toggleReactionAndRefresh(\'' + targetType + '\', ' + targetId + ', \'like\')');
  parent.appendChild(likeButton);

  var dislikeButton = createEl('button', 'btn btn-light btn-small', 'Không thích (' + dislikes + ')');
  dislikeButton.type = 'button';
  dislikeButton.setAttribute('onclick', 'toggleReactionAndRefresh(\'' + targetType + '\', ' + targetId + ', \'dislike\')');
  parent.appendChild(dislikeButton);

  if (isLoggedIn()) {
    var mine = getUserReaction(targetType, targetId, getCurrentUserId());
    if (mine !== '') {
      var chosen = 'Không thích';
      if (mine === 'like') {
        chosen = 'Thích';
      }
      parent.appendChild(createEl('span', 'muted', 'Bạn đã chọn: ' + chosen));
    }
  }
}

function toggleReactionAndRefresh(targetType, targetId, type) {
  if (!isLoggedIn()) {
    alert('Bạn cần đăng nhập để tương tác.');
    return;
  }
  toggleReaction(targetType, targetId, type);
  if (document.getElementById('post-detail') !== null) {
    renderPostPage();
  } else {
    renderHomePosts();
  }
}

function fillTopicFilter() {
  var select = document.getElementById('home-topic');
  if (select === null) {
    return;
  }
  var added = {};
  for (var i = 1; i <= getPostCount(); i++) {
    var post = getPost(i);
    if (post === null || post.status === 'deleted' || !canView(post)) {
      continue;
    }
    var tags = getTagList(post.tags);
    for (var j = 0; j < tags.length; j++) {
      if (added[tags[j]] !== true) {
        added[tags[j]] = true;
        var option = createEl('option', '', tags[j]);
        option.value = tags[j];
        select.appendChild(option);
      }
    }
  }
}

function hasTag(post, topic) {
  var tags = getTagList(post.tags);
  for (var i = 0; i < tags.length; i++) {
    if (tags[i] === topic) {
      return true;
    }
  }
  return false;
}

function postScore(post, sort) {
  if (sort === 'useful') {
    return countReactions('post', post.id, 'like');
  }
  if (sort === 'hot') {
    return countCommentsForPost(post.id);
  }
  return post.id;
}

function renderHomePosts() {
  var list = document.getElementById('home-post-list');
  if (list === null) {
    return;
  }
  clearEl(list);

  var keyword = document.getElementById('home-search').value;
  var topic = document.getElementById('home-topic').value;
  var sort = document.getElementById('home-sort').value;

  var result = [];
  for (var i = getPostCount(); i >= 1; i--) {
    var post = getPost(i);
    if (post === null || post.status === 'deleted' || !canView(post)) {
      continue;
    }
    if (!postMatches(post, keyword) || (topic !== '' && !hasTag(post, topic))) {
      continue;
    }
    result[result.length] = post;
  }

  for (var a = 0; a < result.length - 1; a++) {
    for (var b = 0; b < result.length - 1 - a; b++) {
      if (postScore(result[b], sort) < postScore(result[b + 1], sort)) {
        var temp = result[b];
        result[b] = result[b + 1];
        result[b + 1] = temp;
      }
    }
  }

  for (var k = 0; k < result.length; k++) {
    renderPostCard(result[k], list);
  }

  if (result.length === 0) {
    list.appendChild(createEl('p', 'empty', 'Không có bài viết phù hợp.'));
  }
}

function renderPostCard(post, parent) {
  var card = createEl('div', 'card', '');

  var titleLink = makeLink('#', post.title, 'post-title');
  titleLink.setAttribute('onclick', 'openPost(' + post.id + '); return false;');
  card.appendChild(titleLink);

  var meta = createEl('div', 'meta', '');
  meta.appendChild(createEl('span', 'badge', visibilityText(post.visibility)));
  if (isLoggedIn() && (getCurrentUserId() === post.author || isModerator())) {
    meta.appendChild(createEl('span', 'badge badge-warn', statusText(post.status)));
  }
  meta.appendChild(document.createTextNode(' Đăng bởi ' + getAuthorName(post.author)));
  card.appendChild(meta);

  card.appendChild(createEl('p', 'post-content', post.content));

  renderTags(post.tags, card);

  renderPostMedia(post, card);

  var reactionRow = createEl('div', 'actions', '');
  renderReactionButtons('post', post.id, reactionRow);
  var detailLink = makeLink('#', 'Xem chi tiết (' + countCommentsForPost(post.id) + ' bình luận)', '');
  detailLink.setAttribute('onclick', 'openPost(' + post.id + '); return false;');
  reactionRow.appendChild(detailLink);
  card.appendChild(reactionRow);

  parent.appendChild(card);
}

function runHomeSearch() {
  renderHomePosts();
  return false;
}

function initHomePage() {
  fillTopicFilter();
  renderHomePosts();

  var userStat = document.getElementById('stat-users');
  var postStat = document.getElementById('stat-posts');
  var resourceStat = document.getElementById('stat-resources');
  if (userStat !== null) {
    userStat.textContent = getUserCount();
  }
  var postTotal = 0;
  for (var i = 1; i <= getPostCount(); i++) {
    var post = getPost(i);
    if (post !== null && post.status !== 'deleted' && canView(post)) {
      postTotal++;
    }
  }
  var resourceTotal = 0;
  for (var j = 1; j <= getResourceCount(); j++) {
    var resource = getResource(j);
    if (resource !== null && resource.status !== 'deleted' && canView(resource)) {
      resourceTotal++;
    }
  }
  if (postStat !== null) {
    postStat.textContent = postTotal;
  }
  if (resourceStat !== null) {
    resourceStat.textContent = resourceTotal;
  }

  var hint = document.getElementById('home-login-hint');
  if (hint !== null) {
    if (isLoggedIn()) {
      hint.style.display = 'none';
    } else {
      hint.style.display = 'block';
    }
  }
}

function renderPostPage() {
  var box = document.getElementById('post-detail');
  if (box === null) {
    return;
  }
  clearEl(box);

  var id = getNumber('selectedPost');
  if (id === 0) {
    box.appendChild(createEl('p', 'empty', 'Chưa chọn bài viết. Hãy quay lại trang chủ.'));
    return;
  }

  var post = getPost(id);
  if (post === null || !canView(post)) {
    box.appendChild(createEl('p', 'empty', 'Không tìm thấy bài viết hoặc bạn không có quyền xem.'));
    return;
  }

  var card = createEl('div', 'card card-highlight', '');

  card.appendChild(createEl('h1', 'post-title', post.title));

  var meta = createEl('div', 'meta', '');
  meta.appendChild(createEl('span', 'badge', visibilityText(post.visibility)));
  if (isLoggedIn() && (getCurrentUserId() === post.author || isModerator())) {
    meta.appendChild(createEl('span', 'badge badge-warn', statusText(post.status)));
  }
  meta.appendChild(document.createTextNode(' Đăng bởi ' + getAuthorName(post.author)));
  card.appendChild(meta);

  if (post.note !== '' && (getCurrentUserId() === post.author || isModerator())) {
    card.appendChild(createEl('div', 'notice', 'Ghi chú kiểm duyệt: ' + post.note));
  }

  card.appendChild(createEl('p', 'post-content', post.content));

  renderTags(post.tags, card);

  renderPostMedia(post, card);

  var reactionRow = createEl('div', 'actions', '');
  renderReactionButtons('post', post.id, reactionRow);
  card.appendChild(reactionRow);

  var actions = createEl('div', 'actions', '');

  if (isLoggedIn() && getCurrentUserId() === post.author) {
    var editButton = createEl('button', 'btn btn-light btn-small', 'Sửa bài');
    editButton.type = 'button';
    editButton.setAttribute('onclick', 'openEditPost(' + post.id + ')');
    actions.appendChild(editButton);
  }

  if (isLoggedIn() && (getCurrentUserId() === post.author || isModerator())) {
    var deleteButton = createEl('button', 'btn btn-danger btn-small', 'Xoá bài');
    deleteButton.type = 'button';
    deleteButton.setAttribute('onclick', 'deletePost(' + post.id + ')');
    actions.appendChild(deleteButton);
  }

  if (isLoggedIn() && getCurrentUserId() !== post.author) {
    var reportButton = createEl('button', 'btn btn-light btn-small', 'Báo cáo');
    reportButton.type = 'button';
    reportButton.setAttribute('onclick', 'reportPost(' + post.id + ')');
    actions.appendChild(reportButton);
  }

  var backLink = makeLink('index.html', 'Quay lại trang chủ', '');
  actions.appendChild(backLink);
  card.appendChild(actions);

  box.appendChild(card);

  renderCommentArea();
  renderComments(post.id);
}

function renderCommentArea() {
  var area = document.getElementById('comment-area');
  if (area === null) {
    return;
  }
  clearEl(area);

  if (!isLoggedIn()) {
    var hint = createEl('div', 'login-hint', 'Bạn cần đăng nhập để bình luận. ');
    hint.appendChild(makeLink('login.html', 'Đăng nhập ngay', ''));
    area.appendChild(hint);
    return;
  }

  if (replyTo > 0) {
    var indicator = createEl('div', 'reply-indicator', 'Đang trả lời bình luận. ');
    var cancelButton = createEl('button', 'btn btn-light btn-small', 'Huỷ trả lời');
    cancelButton.type = 'button';
    cancelButton.setAttribute('onclick', 'cancelReply()');
    indicator.appendChild(cancelButton);
    area.appendChild(indicator);
  }

  var form = createEl('form', 'form-row', '');
  form.setAttribute('onsubmit', 'return submitComment()');

  var label = createEl('label', '', 'Nội dung bình luận');
  label.setAttribute('for', 'comment-input');
  form.appendChild(label);

  var textarea = createEl('textarea', '', '');
  textarea.id = 'comment-input';
  textarea.setAttribute('rows', '3');
  textarea.setAttribute('cols', '60');
  form.appendChild(textarea);

  form.appendChild(createEl('label', '', 'Đính kèm (không bắt buộc)'));

  var typeSelect = createEl('select', '', '');
  typeSelect.id = 'comment-media-type';
  var values = ['none', 'image', 'video', 'link'];
  for (var i = 0; i < values.length; i++) {
    var option = createEl('option', '', mediaTypeText(values[i]));
    option.value = values[i];
    typeSelect.appendChild(option);
  }
  form.appendChild(createEl('span', 'muted', 'Đính kèm (chọn loại, dán đường dẫn): '));
  form.appendChild(typeSelect);

  var urlInput = createEl('input', '', '');
  urlInput.type = 'text';
  urlInput.id = 'comment-media-url';
  form.appendChild(urlInput);

  var button = createEl('button', 'btn', 'Gửi bình luận');
  button.type = 'submit';
  form.appendChild(button);

  area.appendChild(form);
}

function submitComment() {
  if (!isLoggedIn()) {
    alert('Bạn cần đăng nhập để bình luận.');
    return false;
  }
  var input = document.getElementById('comment-input');
  if (input === null || input.value === '') {
    alert('Vui lòng nhập nội dung bình luận.');
    return false;
  }

  var mediaType = document.getElementById('comment-media-type').value;
  var mediaUrl = document.getElementById('comment-media-url').value;
  if (mediaType !== 'none' && !isValidUrl(mediaUrl)) {
    alert('Đường dẫn đính kèm phải bắt đầu bằng http:// hoặc https://');
    return false;
  }

  var postId = getNumber('selectedPost');
  var id = nextId('comment_count');
  setValue('comment_' + id + '_mediaType', mediaType);
  setValue('comment_' + id + '_mediaUrl', mediaUrl);
  setValue('comment_' + id + '_post', postId);
  setValue('comment_' + id + '_author', getCurrentUserId());
  setValue('comment_' + id + '_parent', replyTo);
  setValue('comment_' + id + '_content', input.value);

  replyTo = 0;
  renderPostPage();
  return false;
}

function startReply(commentId) {
  replyTo = commentId;
  renderCommentArea();
}

function cancelReply() {
  replyTo = 0;
  renderCommentArea();
}

function renderComments(postId) {
  var list = document.getElementById('comment-list');
  var countBox = document.getElementById('comment-count');
  if (list === null) {
    return;
  }
  clearEl(list);

  var comments = getCommentsForPost(postId);
  if (countBox !== null) {
    countBox.textContent = 'Bình luận (' + comments.length + ')';
  }

  var roots = 0;
  for (var i = 0; i < comments.length; i++) {
    if (comments[i].parent === 0) {
      renderCommentItem(comments[i], list, false);
      roots++;
    }
  }

  if (roots === 0) {
    list.appendChild(createEl('p', 'empty', 'Chưa có bình luận nào.'));
  }
}

function renderCommentItem(comment, parent, isReply) {
  var className = 'comment';
  if (isReply) {
    className = 'comment reply';
  }
  var item = createEl('div', className, '');

  item.appendChild(createEl('div', 'comment-head', getAuthorName(comment.author)));
  item.appendChild(createEl('p', 'comment-content', comment.content));
  renderPostMedia(comment, item);

  var reactionRow = createEl('div', 'actions', '');
  renderReactionButtons('comment', comment.id, reactionRow);

  if (!isReply && isLoggedIn()) {
    var replyButton = createEl('button', 'btn btn-light btn-small', 'Trả lời');
    replyButton.type = 'button';
    replyButton.setAttribute('onclick', 'startReply(' + comment.id + ')');
    reactionRow.appendChild(replyButton);
  }

  if (isLoggedIn() && (getCurrentUserId() === comment.author || isModerator())) {
    var deleteButton = createEl('button', 'btn btn-danger btn-small', 'Xoá');
    deleteButton.type = 'button';
    deleteButton.setAttribute('onclick', 'deleteComment(' + comment.id + ')');
    reactionRow.appendChild(deleteButton);
  }

  item.appendChild(reactionRow);
  parent.appendChild(item);

  if (!isReply) {
    for (var i = 1; i <= getCommentCount(); i++) {
      var reply = getComment(i);
      if (reply !== null && reply.post === comment.post && reply.parent === comment.id) {
        renderCommentItem(reply, item, true);
      }
    }
  }
}

function deleteComment(commentId) {
  var comment = getComment(commentId);
  if (comment === null) {
    return;
  }
  if (!isLoggedIn() || (getCurrentUserId() !== comment.author && !isModerator())) {
    alert('Bạn không có quyền xoá bình luận này.');
    return;
  }
  if (!confirm('Bạn chắc chắn muốn xoá bình luận này và các trả lời của nó?')) {
    return;
  }

  for (var i = 1; i <= getCommentCount(); i++) {
    var reply = getComment(i);
    if (reply !== null && reply.parent === commentId) {
      removeCommentData(reply.id);
    }
  }
  removeCommentData(commentId);

  if (replyTo === commentId) {
    replyTo = 0;
  }
  renderPostPage();
}

function removeCommentData(commentId) {
  removeValue('comment_' + commentId + '_post');
  removeValue('comment_' + commentId + '_author');
  removeValue('comment_' + commentId + '_parent');
  removeValue('comment_' + commentId + '_content');
  removeValue('comment_' + commentId + '_mediaType');
  removeValue('comment_' + commentId + '_mediaUrl');
  for (var user = 1; user <= getUserCount(); user++) {
    removeValue(reactionKey('comment', commentId, user));
  }
}

function deletePost(postId) {
  var post = getPost(postId);
  if (post === null) {
    return;
  }
  if (!isLoggedIn() || (getCurrentUserId() !== post.author && !isModerator())) {
    alert('Bạn không có quyền xoá bài viết này.');
    return;
  }
  if (!confirm('Bạn chắc chắn muốn xoá bài viết này?')) {
    return;
  }
  setValue('post_' + postId + '_status', 'deleted');
  closeReportsFor('post', postId);
  alert('Đã xoá bài viết.');
  window.location = 'index.html';
}

function reportPost(postId) {
  var post = getPost(postId);
  if (post === null) {
    return;
  }
  submitReportFor('post', postId, post.author);
}
