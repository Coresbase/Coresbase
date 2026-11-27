//I'll use this later after completing the account process

function Footer() {
  return (
    <footer className="bg-gray-800 text-white py-6">
      <div className="container mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Brand & Tagline */}
        <div className="text-center md:text-left">
          <span className="font-semibold text-lg tracking-wide">Coresbase</span>
          <p className="text-xs text-gray-400 mt-1">
            Building better digital experiences.
          </p>
        </div>

        {/* Navigation / Quick Links */}
        <div className="flex flex-wrap justify-center gap-6 text-sm text-gray-300">
          <a href="/about" className="hover:text-white transition-colors">
            About
          </a>
          <a href="/privacy" className="hover:text-white transition-colors">
            Privacy Policy
          </a>
          <a href="/terms" className="hover:text-white transition-colors">
            Terms of Service
          </a>
          <a href="/contact" className="hover:text-white transition-colors">
            Contact
          </a>
        </div>

        {/* Social Links (X SVG) */}
        <div className="flex items-center gap-4">
          <a
            href="https://x.com/Coresbase"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Follow Coresbase on X"
            className="text-gray-400 hover:text-white transition-colors"
          >
            <svg
              className="w-5 h-5 fill-current"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
          </a>
        </div>

      </div>

      {/* Bottom Copyright Bar */}
      <div className="container mx-auto px-4 mt-6 pt-4 border-t border-gray-700 text-center">
        <p className="text-xs text-gray-400">
          &copy; 2026 Coresbase. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

export default Footer;
