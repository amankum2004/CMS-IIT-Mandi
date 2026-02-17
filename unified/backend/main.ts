import app from './src/index'
try {
  app.listen(3000, () => {
    console.log("CMS Backend Services running on port 3000. OKK");
  });
} catch (err) {
  console.error("Error starting server:", err);
}
