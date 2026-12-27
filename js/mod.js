function initModPage() {
  if (!requireMod()) {
    return;
  }
  renderModStats();
  renderTopPosts();
  renderTopics();
  renderPendingPosts();
  renderPendingResources();
  renderOpenReports();
}

function renderModStats() {
  var body = document.getElementById('mod-stats-body');
  if (body === null) {
    return;
  }
  clearEl(body);

  var postTotal = 0;
  for (var i = 1; i <= getPostCount(); i++) {
    var post = getPost(i);
    if (post !== null && post.status !== 'deleted') {
      postTotal++;
    }
  }

  var resourceTotal = 0;
  for (var j = 1; j <= getResourceCount(); j++) {
    var resource = getResource(j);
    if (resource !== null && resource.status !== 'deleted') {
      resourceTotal++;
    }
  }

  var commentTotal = 0;
  for (var k = 1; k <= getCommentCount(); k++) {
    if (getComment(k) !== null) {
      commentTotal++;
    }
  }

  var openReportTotal = 0;
  for (var r = 1; r <= getReportCount(); r++) {
    var report = getReport(r);
    if (report !== null && report.status === 'open') {
      openReportTotal++;
    }
  }

  addStatRow(body, 'Người dùng', getUserCount());
  addStatRow(body, 'Bài viết', postTotal);
  addStatRow(body, 'Tài liệu', resourceTotal);
  addStatRow(body, 'Bình luận', commentTotal);
  addStatRow(body, 'Báo cáo đang mở', openReportTotal);
}

function addStatRow(body, label, value) {
  var row = createEl('tr', '', '');
  row.appendChild(createEl('td', '', label));
  row.appendChild(createEl('td', '', value));
  body.appendChild(row);
}

function getLivePosts() {
  var list = [];
  for (var i = 1; i <= getPostCount(); i++) {
    var post = getPost(i);
    if (post !== null && post.status === 'approved' && post.visibility !== 'me') {
      post.likes = countReactions('post', post.id, 'like');
      post.comments = countCommentsForPost(post.id);
      list[list.length] = post;
    }
  }
  return list;
}

function renderTopPosts() {
  var body = document.getElementById('mod-top-body');
  clearEl(body);
  var list = getLivePosts();

  for (var a = 0; a < list.length - 1; a++) {
    for (var b = 0; b < list.length - 1 - a; b++) {
      if (list[b].likes + list[b].comments < list[b + 1].likes + list[b + 1].comments) {
        var temp = list[b];
        list[b] = list[b + 1];
        list[b + 1] = temp;
      }
    }
  }

  for (var i = 0; i < list.length && i < 5; i++) {
    var row = createEl('tr', '', '');
    row.appendChild(createEl('td', '', list[i].title));
    row.appendChild(createEl('td', '', list[i].likes));
    row.appendChild(createEl('td', '', list[i].comments));
    body.appendChild(row);
  }
}

function renderTopics() {
  var body = document.getElementById('mod-topic-body');
  clearEl(body);
  var posts = getLivePosts();
  var names = [];
  var counts = [];
  var likes = [];

  for (var i = 0; i < posts.length; i++) {
    var tags = getTagList(posts[i].tags);
    for (var j = 0; j < tags.length; j++) {
      var found = -1;
      for (var n = 0; n < names.length; n++) {
        if (names[n] === tags[j]) {
          found = n;
        }
      }
      if (found === -1) {
        found = names.length;
        names[found] = tags[j];
        counts[found] = 0;
        likes[found] = 0;
      }
      counts[found]++;
      likes[found] = likes[found] + posts[i].likes;
    }
  }

  for (var a = 0; a < names.length - 1; a++) {
    for (var b = 0; b < names.length - 1 - a; b++) {
      if (counts[b] < counts[b + 1]) {
        var tempName = names[b];
        names[b] = names[b + 1];
        names[b + 1] = tempName;
        var tempCount = counts[b];
        counts[b] = counts[b + 1];
        counts[b + 1] = tempCount;
        var tempLike = likes[b];
        likes[b] = likes[b + 1];
        likes[b + 1] = tempLike;
      }
    }
  }

  for (var k = 0; k < names.length && k < 5; k++) {
    var row = createEl('tr', '', '');
    row.appendChild(createEl('td', '', names[k]));
    row.appendChild(createEl('td', '', counts[k]));
    row.appendChild(createEl('td', '', likes[k]));
    body.appendChild(row);
  }
}

function getPriority(targetType, item) {
  if (countOpenReportsFor(targetType, item.id) > 0) {
    return 3;
  }
  if (item.visibility === 'public') {
    return 2;
  }
  return 1;
}

function priorityText(level) {
  if (level === 3) {
    return 'Ưu tiên cao';
  }
  if (level === 2) {
    return 'Ưu tiên vừa';
  }
  return 'Ưu tiên thấp';
}

function renderPendingPosts() {
  var box = document.getElementById('pending-posts');
  if (box === null) {
    return;
  }
  clearEl(box);

  var total = 0;
  for (var level = 3; level >= 1; level--) {
    for (var i = 1; i <= getPostCount(); i++) {
      var post = getPost(i);
      if (post === null || post.status !== 'pending' || getPriority('post', post) !== level) {
        continue;
      }
      var card = createEl('div', 'card', '');
      card.appendChild(createEl('h3', '', post.title));
      card.appendChild(createEl('span', 'badge badge-warn', priorityText(level)));
      card.appendChild(createEl('p', 'meta', 'Tác giả: ' + getAuthorName(post.author) + ' - ' + visibilityText(post.visibility)));
      card.appendChild(createEl('p', '', post.content));
      renderTags(post.tags, card);
      renderPostMedia(post, card);
      card.appendChild(buildPostModActions(post.id));
      box.appendChild(card);
      total++;
    }
  }

  if (total === 0) {
    box.appendChild(createEl('p', 'empty', 'Không có bài viết chờ duyệt.'));
  }
}

function buildPostModActions(postId) {
  var actions = createEl('div', 'actions', '');

  var viewButton = createEl('button', 'btn btn-light btn-small', 'Xem chi tiết');
  viewButton.type = 'button';
  viewButton.setAttribute('onclick', 'openPost(' + postId + ')');
  actions.appendChild(viewButton);

  var approveButton = createEl('button', 'btn btn-small', 'Duyệt');
  approveButton.type = 'button';
  approveButton.setAttribute('onclick', 'moderatePost(' + postId + ', \'approved\')');
  actions.appendChild(approveButton);

  var editButton = createEl('button', 'btn btn-light btn-small', 'Yêu cầu sửa');
  editButton.type = 'button';
  editButton.setAttribute('onclick', 'moderatePost(' + postId + ', \'needs_edit\')');
  actions.appendChild(editButton);

  var rejectButton = createEl('button', 'btn btn-danger btn-small', 'Từ chối');
  rejectButton.type = 'button';
  rejectButton.setAttribute('onclick', 'moderatePost(' + postId + ', \'rejected\')');
  actions.appendChild(rejectButton);

  var deleteButton = createEl('button', 'btn btn-danger btn-small', 'Xoá');
  deleteButton.type = 'button';
  deleteButton.setAttribute('onclick', 'moderatePost(' + postId + ', \'deleted\')');
  actions.appendChild(deleteButton);

  return actions;
}

function moderatePost(postId, status) {
  if (status === 'deleted') {
    if (!confirm('Bạn chắc chắn muốn xoá bài viết này?')) {
      return;
    }
    setValue('post_' + postId + '_status', 'deleted');
    closeReportsFor('post', postId);
    alert('Đã xoá bài viết.');
    initModPage();
    return;
  }

  var note = '';
  if (status === 'needs_edit' || status === 'rejected') {
    note = prompt('Nhập ghi chú cho tác giả:');
    if (note === null || note === '') {
      return;
    }
  }

  setValue('post_' + postId + '_status', status);
  setValue('post_' + postId + '_note', note);
  alert('Đã cập nhật trạng thái bài viết.');
  initModPage();
}

function renderPendingResources() {
  var box = document.getElementById('pending-resources');
  if (box === null) {
    return;
  }
  clearEl(box);

  var total = 0;
  for (var level = 3; level >= 1; level--) {
    for (var i = 1; i <= getResourceCount(); i++) {
      var resource = getResource(i);
      if (resource === null || resource.status !== 'pending' || getPriority('resource', resource) !== level) {
        continue;
      }
      var card = createEl('div', 'card', '');
      card.appendChild(createEl('h3', '', resource.title));
      card.appendChild(createEl('span', 'badge badge-warn', priorityText(level)));
      card.appendChild(createEl('p', 'meta', 'Chủ sở hữu: ' + getAuthorName(resource.owner) + ' - ' + resource.type + ' - ' + resource.subject));
      card.appendChild(createEl('p', '', resource.description));

      var link = makeLink(resource.url, 'Mở tài liệu', '');
      link.setAttribute('target', '_blank');
      card.appendChild(link);

      card.appendChild(buildResourceModActions(resource.id));
      box.appendChild(card);
      total++;
    }
  }

  if (total === 0) {
    box.appendChild(createEl('p', 'empty', 'Không có tài liệu chờ duyệt.'));
  }
}

function buildResourceModActions(resourceId) {
  var actions = createEl('div', 'actions', '');

  var approveButton = createEl('button', 'btn btn-small', 'Duyệt');
  approveButton.type = 'button';
  approveButton.setAttribute('onclick', 'moderateResource(' + resourceId + ', \'approved\')');
  actions.appendChild(approveButton);

  var editButton = createEl('button', 'btn btn-light btn-small', 'Yêu cầu sửa');
  editButton.type = 'button';
  editButton.setAttribute('onclick', 'moderateResource(' + resourceId + ', \'needs_edit\')');
  actions.appendChild(editButton);

  var rejectButton = createEl('button', 'btn btn-danger btn-small', 'Từ chối');
  rejectButton.type = 'button';
  rejectButton.setAttribute('onclick', 'moderateResource(' + resourceId + ', \'rejected\')');
  actions.appendChild(rejectButton);

  var deleteButton = createEl('button', 'btn btn-danger btn-small', 'Xoá');
  deleteButton.type = 'button';
  deleteButton.setAttribute('onclick', 'moderateResource(' + resourceId + ', \'deleted\')');
  actions.appendChild(deleteButton);

  return actions;
}

function moderateResource(resourceId, status) {
  if (status === 'deleted') {
    if (!confirm('Bạn chắc chắn muốn xoá tài liệu này?')) {
      return;
    }
    setValue('resource_' + resourceId + '_status', 'deleted');
    closeReportsFor('resource', resourceId);
    alert('Đã xoá tài liệu.');
    initModPage();
    return;
  }

  var note = '';
  if (status === 'needs_edit' || status === 'rejected') {
    note = prompt('Nhập ghi chú cho chủ tài liệu:');
    if (note === null || note === '') {
      return;
    }
  }

  setValue('resource_' + resourceId + '_status', status);
  setValue('resource_' + resourceId + '_note', note);
  alert('Đã cập nhật trạng thái tài liệu.');
  initModPage();
}

function renderOpenReports() {
  var box = document.getElementById('open-reports');
  if (box === null) {
    return;
  }
  clearEl(box);

  var total = 0;
  for (var i = 1; i <= getReportCount(); i++) {
    var report = getReport(i);
    if (report === null || report.status !== 'open') {
      continue;
    }

    var card = createEl('div', 'card', '');
    var targetName = 'Nội dung đã bị xoá';
    if (report.targetType === 'post') {
      var post = getPost(report.targetId);
      if (post !== null) {
        targetName = post.title;
      }
    } else {
      var resource = getResource(report.targetId);
      if (resource !== null) {
        targetName = resource.title;
      }
    }

    card.appendChild(createEl('h3', '', 'Báo cáo: ' + targetName));
    var typeText = 'Tài liệu';
    if (report.targetType === 'post') {
      typeText = 'Bài viết';
    }
    card.appendChild(createEl('p', 'meta', 'Người báo cáo: ' + getAuthorName(report.reporter) + ' - Loại: ' + typeText));
    card.appendChild(createEl('p', '', 'Lý do: ' + report.reason));

    var actions = createEl('div', 'actions', '');

    if (report.targetType === 'post') {
      var viewButton = createEl('button', 'btn btn-light btn-small', 'Xem bài');
      viewButton.type = 'button';
      viewButton.setAttribute('onclick', 'openPost(' + report.targetId + ')');
      actions.appendChild(viewButton);
    } else {
      var resource = getResource(report.targetId);
      if (resource !== null) {
        var link = makeLink(resource.url, 'Mở tài liệu', '');
        link.setAttribute('target', '_blank');
        actions.appendChild(link);
      }
    }

    var resolveButton = createEl('button', 'btn btn-small', 'Đã xử lý');
    resolveButton.type = 'button';
    resolveButton.setAttribute('onclick', 'markReport(' + report.id + ', \'resolved\')');
    actions.appendChild(resolveButton);

    var dismissButton = createEl('button', 'btn btn-light btn-small', 'Bỏ qua');
    dismissButton.type = 'button';
    dismissButton.setAttribute('onclick', 'markReport(' + report.id + ', \'dismissed\')');
    actions.appendChild(dismissButton);

    var deleteButton = createEl('button', 'btn btn-danger btn-small', 'Xoá nội dung');
    deleteButton.type = 'button';
    deleteButton.setAttribute('onclick', 'deleteReportedContent(' + report.id + ')');
    actions.appendChild(deleteButton);

    card.appendChild(actions);
    box.appendChild(card);
    total++;
  }

  if (total === 0) {
    box.appendChild(createEl('p', 'empty', 'Không có báo cáo đang mở.'));
  }
}

function markReport(reportId, status) {
  setValue('report_' + reportId + '_status', status);
  alert('Đã cập nhật trạng thái báo cáo.');
  initModPage();
}

function deleteReportedContent(reportId) {
  var report = getReport(reportId);
  if (report === null) {
    return;
  }
  if (!confirm('Bạn chắc chắn muốn xoá nội dung bị báo cáo?')) {
    return;
  }
  if (report.targetType === 'post') {
    setValue('post_' + report.targetId + '_status', 'deleted');
  } else {
    setValue('resource_' + report.targetId + '_status', 'deleted');
  }
  setValue('report_' + reportId + '_status', 'resolved');
  closeReportsFor(report.targetType, report.targetId);
  alert('Đã xoá nội dung và đánh dấu báo cáo đã xử lý.');
  initModPage();
}
