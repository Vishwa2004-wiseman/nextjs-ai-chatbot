<html>
    <body>
        <div id="app"></div>
        <script type="text/javascript">
        const app = document.getElementById('app');

        //Create a new H1 element
        const header = document.createElement('h1');

        //Create a new text node for the H1 element
        const text = 'Develop. Preview. Ship';
        const headerContent = document.createTextNode(text);

        //Append the text node to the H1 element
        header.appendChild(headerContent);

        //Place the H1 element inside the div
        app.appendChild(header);
        </script?>
    </body>
</html>

//Instead of :
<html>
    <body>
        <div id="'app"></div>
        <script src="https://unpkg.com/react@18/umd/react.development.js"></script>
        <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
        <script type=""text/javascript">
            const app = document.getElementById('app');
            const header = document.createElement('h1');
            const text = 'Develop';
            const headercontent = document.createTextNode(text);

            header.appendChild(headercontent);
            app.appendChild(header);
        </script>
    </body>
</html>

//Instead of directly ,manipulating the DOM, you can use React to create and render components. Here's an example of how to do that:

<html>
    <body>
        <div id="'app"></div>
        <script src="https://unpkg.com/react@18/umd/react.development.js"></script>
        <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
        <script type=""text/javascript">
            const app = document.getElementById('app');
            const root = ReactDOM.createRoot(app);
            root.render(<h1>Develop</h1>) //We  got an syntax error -> cause <h1></h1> is not a valid JS, it is JSX.
        </script>
    </body>
</html>

function HomePage() {
    const names = ['Ada','Grace','Tommy']

    const [likes, setLikes] = React.useState(0); //likes => the first item in the array is the state value, which you can name anything. setLikes => The second item in the array is a function to update the value. You can name the update function anything, but it's common to prefix it with set followed by the name of the state variable you're updating. 0 => add the initial value fo our likes state to 0.

    function handleClick() {
        console.log("increment like count")
        setLikes(likes +1) //now we can call our state updater function, setLikes in our HomePage component, let's add it inside the handleClick() function we previously defined.
    }

    return (
        <div>
            <Header title="Develop" />
            <ul>
                {names.map((name) => (
                    <li key={name}>{name}</li>
                ))}
            </ul>
            <button onClick={handleClick}>Like{likes}</button> //{likes} => we can check the initial state is working by using the state variable inside our component.
        </div>
    )
}