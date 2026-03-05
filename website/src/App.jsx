import Navbar from './components/Navbar'
import Hero from './components/Hero'
import Features from './components/Features'
import Architecture from './components/Architecture'
import UseCases from './components/UseCases'
import Docs from './components/Docs'
import Pricing from './components/Pricing'
import Footer from './components/Footer'

function App() {
  return (
    <div className="min-h-screen bg-dark text-white">
      <Navbar />
      <Hero />
      <Features />
      <Architecture />
      <UseCases />
      <Docs />
      <Pricing />
      <Footer />
    </div>
  )
}

export default App
