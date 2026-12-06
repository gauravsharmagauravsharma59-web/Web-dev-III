export default function Footer() {
  return (
    <footer className="site-footer">
      <div
        className="container"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          gap: '0.75rem',
        }}
      >
        <span>
          <strong>CartCraft</strong> — Full Stack MERN E-Commerce &amp; Order Management System
        </span>
        <span>Built with React, Node.js, Express &amp; MongoDB</span>
      </div>
    </footer>
  );
}
