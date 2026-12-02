const FILE_NAME = "database.json";

function getDbFile() {
  const files = DriveApp.getFilesByName(FILE_NAME);
  if (files.hasNext()) {
    return files.next();
  }
  const initialData = JSON.stringify({ products: [], orders: [], reviews: [], messages: [] }, null, 2);
  return DriveApp.createFile(FILE_NAME, initialData, MimeType.PLAIN_TEXT);
}

function doGet(e) {
  const file = getDbFile();
  const content = file.getBlob().getDataAsString();
  return ContentService.createTextOutput(content).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const file = getDbFile();
    const db = JSON.parse(file.getBlob().getDataAsString());
    const payload = JSON.parse(e.postData.contents);

    if (payload.action === "createOrder") {
      db.orders.unshift(payload.order);
    } else if (payload.action === "updateOrder") {
      const idx = db.orders.findIndex(o => o.orderId === payload.order.orderId);
      if (idx !== -1) db.orders[idx] = payload.order;
    } else if (payload.action === "addReview") {
      db.reviews.unshift(payload.review);
    } else if (payload.action === "contactMessage") {
      db.messages.unshift(payload);
    }

    file.setContent(JSON.stringify(db, null, 2));
    return ContentService.createTextOutput(JSON.stringify({ status: "success" })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
